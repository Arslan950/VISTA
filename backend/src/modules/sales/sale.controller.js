import mongoose from "mongoose";
import { Sale } from "./sale.model.js";
import { Inventory } from "../inventory/inventory.model.js";
import { Coupon } from "../campaigns/coupon.model.js";
import { Email } from "../email/email.model.js";
import { ApiResponse } from "../../utils/api-response.js";
import { ApiError } from "../../utils/api-error.js";
import { asyncHandler } from "../../utils/async-handler.js";

const TZ = "Asia/Kolkata";
const DAY_MS = 86400000;
const COUNTED = { $nin: ["cancelled", "returned"] }; 

const ownerOf = (req) => new mongoose.Types.ObjectId(req.user._id);

const parseDays = (value, fallback = 30) => {
    const n = parseInt(String(value ?? "").replace("d", ""), 10);
    return Number.isFinite(n) ? Math.min(Math.max(n, 1), 365) : fallback;
};

const dayKey = (date) => date.toLocaleDateString("en-CA", { timeZone: TZ }); 

const rangeStart = (days) =>
    new Date(`${dayKey(new Date(Date.now() - (days - 1) * DAY_MS))}T00:00:00+05:30`);

const round2 = (n) => Math.round(n * 100) / 100;
const pctChange = (cur, prev) => (prev === 0 ? null : Math.round(((cur - prev) / prev) * 1000) / 10);
const normalizeCouponCode = (value) => String(value ?? "").trim().toUpperCase();
const validCouponFilter = (code, email) => ({
    code,
    customerEmail: email,
    isUsed: false,
    expiresAt: { $gt: new Date() },
});

const validateCoupon = asyncHandler(async (req, res) => {
    const code = normalizeCouponCode(req.body.code);
    const customerEmail = String(req.body.email ?? "").trim().toLowerCase();

    if (!code || !customerEmail) {
        throw new ApiError(400, "Coupon code and customer email are required");
    }

    const coupon = await Coupon.findOne(validCouponFilter(code, customerEmail))
        .select("code discountAmount expiresAt")
        .lean();

    if (!coupon) {
        throw new ApiError(404, "Coupon code is invalid, expired, already used, or does not belong to this customer");
    }

    return res.status(200).json(
        new ApiResponse(200, coupon, "Coupon is valid")
    );
});

const cartSell = asyncHandler(async (req, res) => {
    const { orderId, customer, items, couponCode: rawCouponCode, orderDate } = req.body;
    const customerName = String(customer?.name ?? "").trim();
    const customerEmail = String(customer?.email ?? "").trim().toLowerCase();
    const couponCode = normalizeCouponCode(rawCouponCode);

    if (!customerName || !customerEmail) {
        throw new ApiError(400, "Customer name and email are required");
    }
    if (!Array.isArray(items) || items.length === 0) {
        throw new ApiError(400, "Add at least 1 item");
    }

    const requestedItems = items.map((item) => {
        const productId = String(item.productId ?? "").trim();
        const quantity = Number(item.quantity);

        if (!mongoose.isObjectIdOrHexString(productId)) {
            throw new ApiError(400, "Each cart item needs a valid productId");
        }
        if (!Number.isInteger(quantity) || quantity < 1) {
            throw new ApiError(400, "Quantity must be a whole number of at least 1");
        }

        return { productId, quantity };
    });

    const requestedQuantities = requestedItems.reduce((quantities, item) => {
        quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
        return quantities;
    }, new Map());
    const date = orderDate ? new Date(orderDate) : new Date();
    if (Number.isNaN(date.getTime())) throw new ApiError(400, "Invalid orderDate");

    const requestedOrderId = orderId ? String(orderId).replace("#", "").trim() : null;
    if (orderId && !requestedOrderId) throw new ApiError(400, "Invalid orderId");

    const createSale = async (id) => {
        const session = await mongoose.startSession();
        try {
            let createdOrder;

            await session.withTransaction(async () => {
                const products = await Inventory.find({
                    _id: { $in: [...requestedQuantities.keys()] },
                    owner: req.user._id,
                }).session(session);
                const productsById = new Map(products.map((product) => [String(product._id), product]));

                if (productsById.size !== requestedQuantities.size) {
                    throw new ApiError(400, "One or more cart products could not be found");
                }

                for (const [productId, quantity] of requestedQuantities) {
                    const product = productsById.get(productId);
                    if (product.stockQuantity < quantity) {
                        throw new ApiError(409, `${product.productName} does not have enough stock`);
                    }
                }

                // Prices and product details always come from inventory, not the browser.
                const saleItems = requestedItems.map((item) => {
                    const product = productsById.get(item.productId);
                    return {
                        productName: product.productName,
                        category: product.category,
                        quantity: item.quantity,
                        unitPrice: product.sellingPrice,
                        unitCost: product.costPrice,
                    };
                });
                const subtotal = saleItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
                let coupon = null;
                let discountAmount = 0;

                if (couponCode) {
                    coupon = await Coupon.findOne(validCouponFilter(couponCode, customerEmail)).session(session);
                    if (!coupon) {
                        throw new ApiError(400, "Coupon code is invalid, expired, already used, or does not belong to this customer");
                    }
                    discountAmount = Math.min(coupon.discountAmount, subtotal);
                }

                const [order] = await Sale.create([{
                    owner: req.user._id,
                    orderId: id,
                    customer: {
                        name: customerName,
                        email: customerEmail,
                        ...(String(customer?.phone ?? "").trim() && { phone: String(customer.phone).trim() }),
                    },
                    items: saleItems,
                    subtotal,
                    discount: discountAmount,
                    totalAmount: subtotal - discountAmount,
                    orderDate: date,
                }], { session });

                for (const [productId, quantity] of requestedQuantities) {
                    const product = productsById.get(productId);
                    const stockQuantity = product.stockQuantity - quantity;
                    const updatedProduct = await Inventory.findOneAndUpdate(
                        { _id: product._id, owner: req.user._id, stockQuantity: { $gte: quantity } },
                        { $set: { stockQuantity, totalValue: product.costPrice * stockQuantity } },
                        { new: true, session }
                    );
                    if (!updatedProduct) {
                        throw new ApiError(409, `${product.productName} stock changed before checkout`);
                    }
                }

                if (coupon) {
                    const usedCoupon = await Coupon.findOneAndUpdate(
                        validCouponFilter(couponCode, customerEmail),
                        { $set: { isUsed: true } },
                        { new: true, session }
                    );
                    if (!usedCoupon) {
                        throw new ApiError(409, "Coupon could not be applied. Please try again.");
                    }
                }

                createdOrder = order;
            });

            return createdOrder;
        } finally {
            await session.endSession();
        }
    };

    const attempts = requestedOrderId ? 1 : 5;
    for (let attempt = 0; attempt < attempts; attempt++) {
        const id = requestedOrderId ?? String(Math.floor(10000 + Math.random() * 90000));
        try {
            const order = await createSale(id);
            return res.status(201).json(new ApiResponse(201, order, "Order created and inventory updated successfully"));
        } catch (error) {
            if (error?.code !== 11000 || requestedOrderId || attempt === attempts - 1) throw error;
        }
    }
});

const getOrders = asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const filter = { owner: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const [orders, total] = await Promise.all([
        Sale.find(filter).sort({ orderDate: -1 }).skip((page - 1) * limit).limit(limit).select("-__v"),
        Sale.countDocuments(filter),
    ]);

    return res
        .status(200)
        .json(new ApiResponse(200, { orders, total, page, limit }, "Orders fetched successfully"));
});

const getOrderById = asyncHandler(async (req, res) => {
    const orderId = String(req.params.orderId).replace("#", "").trim();
    const order = await Sale.findOne({ owner: req.user._id, orderId }).select("-__v");
    if (!order) throw new ApiError(404, "Order not found");

    return res.status(200).json(new ApiResponse(200, order, "Order fetched successfully"));
});

const periodTotals = async (owner, from, to) => {
    const [row] = await Sale.aggregate([
        { $match: { owner, status: COUNTED, orderDate: { $gte: from, $lt: to } } },
        {
            $addFields: {
                orderCost: {
                    $reduce: {
                        input: "$items",
                        initialValue: 0,
                        in: { $add: ["$$value", { $multiply: ["$$this.unitCost", "$$this.quantity"] }] },
                    },
                },
            },
        },
        { $group: { _id: null, revenue: { $sum: "$totalAmount" }, cost: { $sum: "$orderCost" }, orders: { $sum: 1 } } },
    ]);

    const revenue = row?.revenue ?? 0;
    const orders = row?.orders ?? 0;
    return {
        revenue,
        orders,
        profit: revenue - (row?.cost ?? 0),
        avgOrderValue: orders ? revenue / orders : 0,
    };
};

const getSalesSummary = asyncHandler(async (req, res) => {
    const days = parseDays(req.query.range);
    const owner = ownerOf(req);
    const start = rangeStart(days);

    const [current, previous] = await Promise.all([
        periodTotals(owner, start, new Date()),
        periodTotals(owner, rangeStart(days * 2), start),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                range: days,
                revenue: round2(current.revenue),
                orders: current.orders,
                avgOrderValue: round2(current.avgOrderValue),
                profit: round2(current.profit),
                changes: {
                    revenue: pctChange(current.revenue, previous.revenue),
                    orders: pctChange(current.orders, previous.orders),
                    avgOrderValue: pctChange(current.avgOrderValue, previous.avgOrderValue),
                    profit: pctChange(current.profit, previous.profit),
                },
            },
            "Sales summary fetched successfully"
        )
    );
});

const getRevenueTrend = asyncHandler(async (req, res) => {
    const days = parseDays(req.query.range);
    const owner = ownerOf(req);

    const rows = await Sale.aggregate([
        { $match: { owner, status: COUNTED, orderDate: { $gte: rangeStart(days), $lte: new Date() } } },
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate", timezone: TZ } },
                revenue: { $sum: "$totalAmount" },
                orders: { $sum: 1 },
            },
        },
    ]);

    const byDay = new Map(rows.map((r) => [r._id, r]));
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
        const key = dayKey(new Date(Date.now() - i * DAY_MS));
        const row = byDay.get(key);
        data.push({ date: key, revenue: round2(row?.revenue ?? 0), orders: row?.orders ?? 0 });
    }

    return res.status(200).json(new ApiResponse(200, { range: days, data }, "Revenue trend fetched successfully"));
});

const getRevenueByCategory = asyncHandler(async (req, res) => {
    const days = parseDays(req.query.range);

    const data = await Sale.aggregate([
        { $match: { owner: ownerOf(req), status: COUNTED, orderDate: { $gte: rangeStart(days), $lte: new Date() } } },
        { $unwind: "$items" },
        {
            $group: {
                _id: "$items.category",
                revenue: { $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] } },
                units: { $sum: "$items.quantity" },
                profit: {
                    $sum: {
                        $multiply: ["$items.quantity", { $subtract: ["$items.unitPrice", "$items.unitCost"] }],
                    },
                },
            },
        },
        { $project: { _id: 0, name: "$_id", revenue: 1, units: 1, profit: 1 } },
        { $sort: { revenue: -1 } },
    ]);

    return res.status(200).json(new ApiResponse(200, { range: days, data }, "Category revenue fetched successfully"));
});

const getTopProducts = asyncHandler(async (req, res) => {
    const days = parseDays(req.query.range);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);

    const data = await Sale.aggregate([
        { $match: { owner: ownerOf(req), status: COUNTED, orderDate: { $gte: rangeStart(days), $lte: new Date() } } },
        { $unwind: "$items" },
        {
            $group: {
                _id: "$items.productName",
                category: { $first: "$items.category" },
                units: { $sum: "$items.quantity" },
                revenue: { $sum: { $multiply: ["$items.quantity", "$items.unitPrice"] } },
            },
        },
        { $project: { _id: 0, name: "$_id", category: 1, units: 1, revenue: 1 } },
        { $sort: { units: -1 } },
        { $limit: limit },
    ]);

    return res.status(200).json(new ApiResponse(200, { range: days, data }, "Top products fetched successfully"));
});

const getInactiveCustomers = asyncHandler(async (req, res) => {
    const days = parseDays(req.query.days);
    const cutoff = new Date(Date.now() - days * DAY_MS);

    const [rows, unrepliedEmails] = await Promise.all([
        Sale.aggregate([
            { $match: { owner: ownerOf(req), status: COUNTED } },
            { $sort: { orderDate: -1 } },
            {
                $group: {
                    _id: "$customer.email",
                    name: { $first: "$customer.name" },
                    phone: { $first: "$customer.phone" },
                    lastOrderDate: { $first: "$orderDate" },
                    lastOrderId: { $first: "$orderId" },
                    lastOrderProducts: { $first: "$items.productName" },
                    orderCount: { $sum: 1 },
                    totalSpent: { $sum: "$totalAmount" },
                },
            },
            { $match: { lastOrderDate: { $lt: cutoff } } },
            { $sort: { totalSpent: -1 } },
            { $limit: 50 },
        ]),
        
        Email.find({ belongsTo: req.user._id, isReplied: false })
            .select("from subject urgencyScore")
            .lean()
    ]);

    const customers = rows.map((r) => {
        const customerEmail = String(r._id ?? "").toLowerCase();

        const openTicket = unrepliedEmails.find((mail) =>
            String(mail.from ?? "").toLowerCase().includes(customerEmail)
        );

        return {
            email: r._id,
            name: r.name,
            phone: r.phone,
            lastOrderDate: r.lastOrderDate,
            lastOrderId: r.lastOrderId,
            lastOrderProducts: r.lastOrderProducts,
            orderCount: r.orderCount,
            totalSpent: round2(r.totalSpent),
            daysInactive: Math.floor((Date.now() - new Date(r.lastOrderDate).getTime()) / DAY_MS),
            segment: r.orderCount > 1 ? "repeat" : "one_time",
            isBlocked: Boolean(openTicket),
            blockReason: openTicket
                ? `Unreplied email: "${openTicket.subject}"`
                : null,
        };
    });

    return res
        .status(200)
        .json(new ApiResponse(200, { days, count: customers.length, customers }, "Inactive customers fetched successfully"));
});

export {
    cartSell,
    validateCoupon,
    getOrders,
    getOrderById,
    getSalesSummary,
    getRevenueTrend,
    getRevenueByCategory,
    getTopProducts,
    getInactiveCustomers,
};
