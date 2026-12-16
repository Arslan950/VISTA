import { Router } from "express";
import {
    cartSell, validateCoupon, getOrders, getOrderById, getSalesSummary,
    getRevenueTrend, getRevenueByCategory, getTopProducts, getInactiveCustomers,
} from "./sale.controller.js";
import { verifyAccessToken } from "../../middleware/auth.middleware.js";

const router = Router();
router.use(verifyAccessToken);

router.route("/validate-coupon").post(validateCoupon);
router.route("/cartSell").post(cartSell);
router.route("/getOrders").get(getOrders);
router.route("/getOrder/:orderId").get(getOrderById);
router.route("/summary").get(getSalesSummary);                 // ?range=30d
router.route("/revenue").get(getRevenueTrend);                 // ?range=30d
router.route("/by-category").get(getRevenueByCategory);        // ?range=30d
router.route("/top-products").get(getTopProducts);             // ?range=30d&limit=5
router.route("/inactive-customers").get(getInactiveCustomers); // ?days=30

export default router;
