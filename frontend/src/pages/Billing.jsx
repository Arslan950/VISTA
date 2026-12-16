import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    BoxesIcon,
    CheckIcon,
    Loader2Icon,
    MinusIcon,
    PackageOpenIcon,
    PlusIcon,
    ReceiptTextIcon,
    SearchIcon,
    ShoppingBagIcon,
    Trash2Icon,
    UserRoundIcon
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../lib/axiosInstance';
import { handleApiError } from '../lib/errorHandler';
import { formatCurrency, formatNumber, toISODate } from '../utils/format';

const fieldClass = 'mt-1.5 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-60';
const primaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60';
const iconButtonClass = 'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-45';

function mapProduct(product) {
    return {
        id: product._id,
        productName: product.productName ?? '',
        productImage: product.productImage ?? '',
        category: product.category ?? 'Uncategorised',
        costPrice: Number(product.costPrice) || 0,
        sellingPrice: Number(product.sellingPrice) || 0,
        stockQuantity: Number(product.stockQuantity) || 0
    };
}

function ProductImage({ product, className = 'h-11 w-11' }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [product.productImage]);

    if (!product.productImage || imageFailed) {
        return (
            <div className={`flex shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ${className}`}>
                <PackageOpenIcon className="h-5 w-5" />
            </div>
        );
    }

    return (
        <img
            src={product.productImage}
            alt=""
            onError={() => setImageFailed(true)}
            className={`${className} shrink-0 rounded-lg bg-canvas object-cover`}
        />
    );
}

export function Billing() {
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All');
    const [customer, setCustomer] = useState({ name: '', email: '', phone: '' });
    const [couponCode, setCouponCode] = useState('');
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [orderDate, setOrderDate] = useState(() => toISODate(new Date()));
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

    const loadProducts = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/inventory/products-list');
            setProducts((response.data.data?.products ?? []).map(mapProduct));
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    const categories = useMemo(
        () => ['All', ...new Set(products.map((product) => product.category).filter(Boolean))],
        [products]
    );

    const filteredProducts = useMemo(() => {
        const search = query.trim().toLowerCase();
        return products.filter((product) => {
            const matchesCategory = category === 'All' || product.category === category;
            const matchesSearch =
                !search ||
                product.productName.toLowerCase().includes(search) ||
                product.category.toLowerCase().includes(search);
            return matchesCategory && matchesSearch;
        });
    }, [category, products, query]);

    const subtotal = useMemo(
        () => cart.reduce((total, item) => total + item.quantity * item.unitPrice, 0),
        [cart]
    );
    const couponDiscount = Number(appliedCoupon?.discountAmount) || 0;
    const appliedDiscount = Math.min(couponDiscount, subtotal);
    const total = subtotal - appliedDiscount;
    const totalItems = cart.reduce((count, item) => count + item.quantity, 0);

    const addToCart = (product) => {
        if (product.stockQuantity < 1) {
            toast.info(`${product.productName} is out of stock.`);
            return;
        }
        const itemInCart = cart.find((item) => item.id === product.id);
        if (itemInCart?.quantity >= product.stockQuantity) {
            toast.warning(`Only ${formatNumber(product.stockQuantity)} ${product.productName} available.`);
            return;
        }
        setCart((current) => {
            const item = current.find((cartItem) => cartItem.id === product.id);
            if (item) {
                if (item.quantity >= product.stockQuantity) return current;
                return current.map((cartItem) =>
                    cartItem.id === product.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem
                );
            }
            return [
                ...current,
                {
                    id: product.id,
                    productName: product.productName,
                    productImage: product.productImage,
                    category: product.category,
                    unitPrice: product.sellingPrice,
                    unitCost: product.costPrice,
                    stockQuantity: product.stockQuantity,
                    quantity: 1
                }
            ];
        });
    };

    const changeQuantity = (id, direction) => {
        const item = cart.find((cartItem) => cartItem.id === id);
        if (!item) return;
        if (direction > 0 && item.quantity >= item.stockQuantity) {
            toast.warning(`Only ${formatNumber(item.stockQuantity)} ${item.productName} available.`);
            return;
        }
        setCart((current) =>
            current.flatMap((cartItem) => {
                if (cartItem.id !== id) return [cartItem];
                const quantity = cartItem.quantity + direction;
                if (quantity < 1 || quantity > cartItem.stockQuantity) return quantity < 1 ? [] : [cartItem];
                return [{ ...cartItem, quantity }];
            })
        );
    };

    const removeFromCart = (id) => {
        setCart((current) => current.filter((item) => item.id !== id));
    };

    const updateCustomer = (field, value) => {
        setCustomer((current) => ({ ...current, [field]: value }));
        if (field === 'email') setAppliedCoupon(null);
    };

    const applyCoupon = async () => {
        const code = couponCode.trim();
        const email = customer.email.trim().toLowerCase();
        if (!email) {
            toast.error('Enter the customer email before applying a coupon.');
            return;
        }
        if (!code) {
            toast.error('Enter a coupon code.');
            return;
        }
        setIsApplyingCoupon(true);
        try {
            const response = await api.post('/sales/validate-coupon', { code, email });
            const coupon = response.data.data;
            setCouponCode(coupon.code);
            setAppliedCoupon(coupon);
            toast.success(`Coupon applied: ${formatCurrency(coupon.discountAmount, { decimals: 2 })} off.`);
        } catch (error) {
            setAppliedCoupon(null);
            handleApiError(error);
        } finally {
            setIsApplyingCoupon(false);
        }
    };

    const submitOrder = async (event) => {
        event.preventDefault();
        if (cart.length === 0) {
            toast.error('Add at least one item before creating an order.');
            return;
        }
        const unavailable = cart.find((item) => {
            const product = products.find((inventoryProduct) => inventoryProduct.id === item.id);
            return !product || item.quantity > product.stockQuantity;
        });
        if (unavailable) {
            toast.error(`${unavailable.productName} no longer has enough stock. Refresh the inventory and update the cart.`);
            return;
        }
        setIsSubmitting(true);
        try {
            const response = await api.post('/sales/cartSell', {
                customer: {
                    name: customer.name.trim(),
                    email: customer.email.trim().toLowerCase(),
                    ...(customer.phone.trim() && { phone: customer.phone.trim() })
                },
                items: cart.map((item) => ({
                    productId: item.id,
                    quantity: item.quantity
                })),
                ...(appliedCoupon && { couponCode: appliedCoupon.code }),
                orderDate:
                    orderDate === toISODate(new Date())
                        ? new Date().toISOString()
                        : new Date(`${orderDate}T12:00:00`).toISOString()
            });
            const order = response.data.data;
            toast.success(`Order #${order.orderId} created successfully.`);
            setCart([]);
            setCustomer({ name: '', email: '', phone: '' });
            setCouponCode('');
            setAppliedCoupon(null);
            setOrderDate(toISODate(new Date()));
            void loadProducts();
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-5">
            <section className="rounded-xl border border-line bg-surface p-5 shadow-card sm:p-6">
                <p className="text-sm font-medium text-primary">Point of sale</p>
                <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-fg">Create a new order</h1>
                        <p className="mt-1 text-sm text-muted">Choose inventory items, capture customer details, and create the sale.</p>
                    </div>
                    <div className="inline-flex items-center gap-2 self-start rounded-lg bg-primary/10 px-3 py-2 text-sm font-medium text-primary sm:self-auto">
                        <ShoppingBagIcon className="h-4 w-4" /> {formatNumber(totalItems)} {totalItems === 1 ? 'item' : 'items'} in cart
                    </div>
                </div>
            </section>

            <div className="grid gap-5 xl:grid-cols-2">
                <section aria-labelledby="inventory-heading" className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                    <div className="border-b border-line p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 id="inventory-heading" className="font-semibold text-fg">Inventory</h2>
                                <p className="mt-0.5 text-sm text-muted">Select products to add them to this order.</p>
                            </div>
                            <span className="rounded-md bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">
                                {formatNumber(filteredProducts.length)} of {formatNumber(products.length)} products
                            </span>
                        </div>
                        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_170px]">
                            <label className="relative block">
                                <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                                <span className="sr-only">Search inventory</span>
                                <input
                                    value={query}
                                    onChange={(event) => setQuery(event.target.value)}
                                    placeholder="Search products or categories"
                                    className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                                />
                            </label>
                            <label>
                                <span className="sr-only">Filter by category</span>
                                <select
                                    value={category}
                                    onChange={(event) => setCategory(event.target.value)}
                                    className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                                >
                                    {categories.map((item) => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex min-h-96 flex-1 items-center justify-center text-muted">
                            <Loader2Icon className="h-5 w-5 animate-spin" />
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="flex min-h-96 flex-1 flex-col items-center justify-center px-5 text-center">
                            <BoxesIcon className="h-8 w-8 text-muted" />
                            <h3 className="mt-3 font-medium text-fg">No products found</h3>
                            <p className="mt-1 max-w-sm text-sm text-muted">
                                {products.length === 0
                                    ? 'Add products in Inventory before creating an order.'
                                    : 'Try a different search or category.'}
                            </p>
                        </div>
                    ) : (
                        <ul className="grid grid-cols-1 content-start gap-2.5 p-3 sm:p-4">
                            {filteredProducts.map((product) => {
                                const cartItem = cart.find((item) => item.id === product.id);
                                const quantityInCart = cartItem?.quantity ?? 0;
                                const isOutOfStock = product.stockQuantity <= 0;
                                const atStockLimit = !isOutOfStock && quantityInCart >= product.stockQuantity;

                                return (
                                    <li
                                        key={product.id}
                                        className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-canvas/40 p-3 transition-colors hover:border-primary/35 hover:bg-surface-2/45 sm:flex-row sm:items-center"
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                            <ProductImage product={product} className="h-12 w-12" />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="truncate text-sm font-semibold text-fg">{product.productName}</p>
                                                    {quantityInCart > 0 && (
                                                        <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                                                            {formatNumber(quantityInCart)} in cart
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                                                    <span className="rounded bg-surface-2 px-2 py-0.5 text-muted">{product.category}</span>
                                                    <span className="font-semibold text-fg">
                                                        {formatCurrency(product.sellingPrice, { decimals: 2 })}
                                                    </span>
                                                    <span className="text-line" aria-hidden="true">•</span>
                                                    <span
                                                        className={`font-medium ${
                                                            isOutOfStock
                                                                ? 'text-danger'
                                                                : product.stockQuantity <= 5
                                                                ? 'text-warning'
                                                                : 'text-primary'
                                                        }`}
                                                    >
                                                        {isOutOfStock
                                                            ? 'Out of stock'
                                                            : `${formatNumber(product.stockQuantity)} in stock`}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => addToCart(product)}
                                            disabled={isOutOfStock || atStockLimit}
                                            className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/40 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:border-line disabled:text-muted disabled:hover:bg-transparent sm:w-auto sm:text-sm"
                                        >
                                            {isOutOfStock ? (
                                                'Out of stock'
                                            ) : atStockLimit ? (
                                                <>
                                                    <CheckIcon className="h-4 w-4" /> Max added
                                                </>
                                            ) : (
                                                <>
                                                    <PlusIcon className="h-4 w-4" /> Add to cart
                                                </>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>

                <form onSubmit={submitOrder} className="overflow-hidden rounded-xl border border-line bg-surface shadow-card xl:sticky xl:top-5 xl:self-start">
                    <div className="flex items-start justify-between gap-4 border-b border-line p-4 sm:p-5">
                        <div>
                            <h2 className="font-semibold text-fg">Order details</h2>
                            <p className="mt-0.5 text-sm text-muted">Customer and billing information.</p>
                        </div>
                        <ReceiptTextIcon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    </div>
                    <div className="space-y-5 p-4 sm:p-5">
                        <fieldset>
                            <legend className="flex items-center gap-2 text-sm font-semibold text-fg">
                                <UserRoundIcon className="h-4 w-4 text-primary" /> Customer
                            </legend>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <label className="sm:col-span-2">
                                    <span className="text-sm font-medium text-fg">Full name</span>
                                    <input
                                        required
                                        value={customer.name}
                                        onChange={(event) => updateCustomer('name', event.target.value)}
                                        placeholder="Customer name"
                                        className={fieldClass}
                                    />
                                </label>
                                <label>
                                    <span className="text-sm font-medium text-fg">Email</span>
                                    <input
                                        required
                                        type="email"
                                        value={customer.email}
                                        onChange={(event) => updateCustomer('email', event.target.value)}
                                        placeholder="customer@example.com"
                                        className={fieldClass}
                                    />
                                </label>
                                <label>
                                    <span className="text-sm font-medium text-fg">
                                        Phone <span className="font-normal text-muted">(optional)</span>
                                    </span>
                                    <input
                                        type="tel"
                                        value={customer.phone}
                                        onChange={(event) => updateCustomer('phone', event.target.value)}
                                        placeholder="Phone number"
                                        className={fieldClass}
                                    />
                                </label>
                            </div>
                        </fieldset>

                        <section aria-labelledby="cart-heading">
                            <div className="flex items-center justify-between gap-3">
                                <h3 id="cart-heading" className="text-sm font-semibold text-fg">Cart</h3>
                                <span className="text-xs text-muted">
                                    {formatNumber(totalItems)} {totalItems === 1 ? 'item' : 'items'}
                                </span>
                            </div>
                            {cart.length === 0 ? (
                                <div className="mt-3 flex min-h-32 flex-col items-center justify-center rounded-lg border border-dashed border-line bg-canvas/50 px-4 text-center">
                                    <ShoppingBagIcon className="h-5 w-5 text-muted" />
                                    <p className="mt-2 text-sm font-medium text-fg">Your cart is empty</p>
                                    <p className="mt-0.5 text-xs text-muted">Add an inventory item to begin.</p>
                                </div>
                            ) : (
                                <ul className="mt-3 max-h-64 divide-y divide-line overflow-y-auto rounded-lg border border-line bg-canvas/40 px-3">
                                    {cart.map((item) => (
                                        <li key={item.id} className="flex items-center gap-2 py-3">
                                            <ProductImage product={item} className="h-9 w-9" />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-fg">{item.productName}</p>
                                                <p className="text-xs text-muted">
                                                    {formatCurrency(item.unitPrice, { decimals: 2 })} each
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1" aria-label={`Quantity for ${item.productName}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => changeQuantity(item.id, -1)}
                                                    className={iconButtonClass}
                                                    aria-label={`Decrease ${item.productName} quantity`}
                                                >
                                                    <MinusIcon className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="w-6 text-center text-sm font-semibold text-fg">{item.quantity}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => changeQuantity(item.id, 1)}
                                                    disabled={item.quantity >= item.stockQuantity}
                                                    className={iconButtonClass}
                                                    aria-label={`Increase ${item.productName} quantity`}
                                                >
                                                    <PlusIcon className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                            <p className="w-20 text-right text-sm font-semibold text-fg">
                                                {formatCurrency(item.quantity * item.unitPrice, { decimals: 2 })}
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.id)}
                                                className="rounded-md p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                                aria-label={`Remove ${item.productName}`}
                                            >
                                                <Trash2Icon className="h-4 w-4" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <label>
                                <span className="text-sm font-medium text-fg">Order date</span>
                                <input
                                    required
                                    type="date"
                                    value={orderDate}
                                    onChange={(event) => setOrderDate(event.target.value)}
                                    className={fieldClass}
                                />
                            </label>
                            <label>
                                <span className="text-sm font-medium text-fg">Coupon code</span>
                                <div className="relative mt-1.5">
                                    <input
                                        type="text"
                                        value={couponCode}
                                        onChange={(event) => {
                                            setCouponCode(event.target.value);
                                            setAppliedCoupon(null);
                                        }}
                                        placeholder="Enter coupon code"
                                        className="w-full rounded-lg border border-line bg-canvas py-2 pl-3 pr-11 text-sm uppercase text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                                    />
                                    <button
                                        type="button"
                                        onClick={applyCoupon}
                                        disabled={isApplyingCoupon || !couponCode.trim()}
                                        className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md bg-primary text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-55"
                                        aria-label="Apply coupon"
                                        title="Apply coupon"
                                    >
                                        {isApplyingCoupon ? (
                                            <Loader2Icon className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <CheckIcon className="h-4 w-4" />
                                        )}
                                    </button>
                                </div>
                            </label>
                        </div>

                        {appliedCoupon && (
                            <p className="-mt-2 text-xs font-medium text-primary">
                                Coupon {appliedCoupon.code} applied - {formatCurrency(couponDiscount, { decimals: 2 })} off.
                            </p>
                        )}

                        <div className="space-y-2 border-t border-line pt-4 text-sm">
                            <div className="flex justify-between text-muted">
                                <span>Subtotal</span>
                                <span>{formatCurrency(subtotal, { decimals: 2 })}</span>
                            </div>
                            <div className="flex justify-between text-muted">
                                <span>Discount</span>
                                <span>-{formatCurrency(appliedDiscount, { decimals: 2 })}</span>
                            </div>
                            <div className="flex justify-between border-t border-line pt-3 text-base font-semibold text-fg">
                                <span>Total</span>
                                <span>{formatCurrency(total, { decimals: 2 })}</span>
                            </div>
                        </div>

                        <button type="submit" disabled={isSubmitting || cart.length === 0} className={`w-full ${primaryButtonClass}`}>
                            {isSubmitting ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <ReceiptTextIcon className="h-4 w-4" />}
                            {isSubmitting ? 'Creating order...' : `Create order - ${formatCurrency(total, { decimals: 2 })}`}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}