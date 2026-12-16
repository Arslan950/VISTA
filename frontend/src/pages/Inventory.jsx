import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    BoxesIcon,
    ImagePlusIcon,
    Loader2Icon,
    PackagePlusIcon,
    PencilIcon,
    SearchIcon,
    Trash2Icon,
    UploadCloudIcon,
    XIcon
} from 'lucide-react';
import { toast } from 'react-toastify';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';
import { useImageURL } from '../hooks/useImageURL';
import { handleApiError } from '../lib/errorHandler';
import api from '../lib/axiosInstance';
import { formatCurrency, formatNumber } from '../utils/format';

const fieldClass = 'mt-1.5 w-full rounded-lg border bg-canvas px-3 py-2 text-sm text-fg placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30';
const labelClass = 'block text-sm font-medium text-fg';
const primaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60';
const secondaryButtonClass = 'rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60';

function mapProduct(product) {
    return {
        id: product._id,
        productImage: product.productImage ?? '',
        productName: product.productName ?? '',
        category: product.category ?? '',
        costPrice: Number(product.costPrice) || 0,
        sellingPrice: Number(product.sellingPrice) || 0,
        stockQuantity: Number(product.stockQuantity) || 0,
        profitPercentage: Number(product.profitPercentage) || 0,
        totalValue: Number(product.totalValue) || 0
    };
}

function stockTone(quantity) {
    if (quantity === 0) return 'bg-danger/10 text-danger ring-danger/25';
    if (quantity <= 5) return 'bg-warning/10 text-warning ring-warning/25';
    return 'bg-primary/10 text-primary ring-primary/25';
}

function stockLabel(quantity) {
    if (quantity === 0) return 'Out of stock';
    if (quantity <= 5) return 'Low stock';
    return 'In stock';
}

function ProductForm({ initial, onSubmit, onCancel, isSaving }) {
    const [values, setValues] = useState(() => ({
        productName: initial?.productName ?? '',
        category: initial?.category ?? '',
        costPrice: initial?.costPrice ?? '',
        sellingPrice: initial?.sellingPrice ?? '',
        stockQuantity: initial?.stockQuantity ?? '',
        productImage: initial?.productImage ?? ''
    }));
    const [imageFile, setImageFile] = useState(null);
    const [localPreview, setLocalPreview] = useState('');
    const [errors, setErrors] = useState({});
    const { uploadImage, loading: isUploading } = useImageURL();

    useEffect(() => () => {
        if (localPreview) URL.revokeObjectURL(localPreview);
    }, [localPreview]);

    const updateValue = (name, value) => {
        setValues((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined, prices: undefined }));
    };

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setErrors((current) => ({ ...current, productImage: 'Choose an image file.' }));
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            setErrors((current) => ({ ...current, productImage: 'Image must be 5 MB or smaller.' }));
            return;
        }

        setImageFile(file);
        setLocalPreview(URL.createObjectURL(file));
        setErrors((current) => ({ ...current, productImage: undefined }));
        // Clear the native input so choosing the same file again also triggers a preview update.
        event.target.value = '';
    };

    const removeSelectedImage = () => {
        setImageFile(null);
        setLocalPreview('');
        setValues((current) => ({ ...current, productImage: initial?.productImage ?? '' }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        const nextErrors = {};
        const costPrice = Number(values.costPrice);
        const sellingPrice = Number(values.sellingPrice);
        const stockQuantity = Number(values.stockQuantity);

        if (values.productName.trim().length < 2) nextErrors.productName = 'Enter a product name with at least 2 characters.';
        if (values.category.trim().length < 2) nextErrors.category = 'Enter a category with at least 2 characters.';
        if (values.costPrice === '' || costPrice < 0) nextErrors.costPrice = 'Enter a valid cost price.';
        if (values.sellingPrice === '' || sellingPrice < 0) nextErrors.sellingPrice = 'Enter a valid selling price.';
        if (values.costPrice !== '' && values.sellingPrice !== '' && sellingPrice < costPrice) nextErrors.prices = 'Selling price cannot be lower than cost price.';
        if (values.stockQuantity === '' || stockQuantity < 0 || !Number.isInteger(stockQuantity)) nextErrors.stockQuantity = 'Enter a whole stock quantity of 0 or more.';
        if (!values.productImage && !imageFile) nextErrors.productImage = 'A product image is required.';

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        let productImage = values.productImage;
        if (imageFile) {
            productImage = await uploadImage(imageFile);
            if (!productImage) return;
        }

        await onSubmit({
            productName: values.productName.trim(),
            category: values.category.trim(),
            costPrice,
            sellingPrice,
            stockQuantity,
            productImage
        });
    };

    const previewImage = localPreview || values.productImage;
    const isBusy = isSaving || isUploading;

    return <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <span className={labelClass}>Product image</span>
        <div className={`mt-1.5 flex flex-col gap-4 rounded-xl border border-dashed p-3 sm:flex-row sm:items-center ${errors.productImage ? 'border-danger' : 'border-line'}`}>
          <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-canvas sm:w-24">
            {previewImage ? <img src={previewImage} alt="Product preview" className="h-full w-full object-cover"/> : <ImagePlusIcon className="h-6 w-6 text-muted"/>}
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="product-image" className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-2 focus-within:ring-2 focus-within:ring-primary">
              <UploadCloudIcon className="h-4 w-4"/> {previewImage ? 'Replace image' : 'Choose image'}
              <input id="product-image" type="file" accept="image/*" onChange={handleImageChange} className="sr-only" disabled={isBusy}/>
            </label>
            <p className="mt-2 text-xs text-muted">PNG, JPG, or WebP up to 5 MB. A local preview appears before upload.</p>
            {imageFile && <p className="mt-1 truncate text-xs text-primary">{imageFile.name}</p>}
          </div>
          {imageFile && <button type="button" onClick={removeSelectedImage} disabled={isBusy} className="self-start rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label="Remove selected image"><XIcon className="h-4 w-4"/></button>}
        </div>
        {errors.productImage && <p className="mt-1 text-xs text-danger">{errors.productImage}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="product-name" className={labelClass}>Product name</label>
          <input id="product-name" autoFocus value={values.productName} onChange={(event) => updateValue('productName', event.target.value)} placeholder="e.g. Wireless keyboard" aria-invalid={Boolean(errors.productName)} className={`${fieldClass} ${errors.productName ? 'border-danger' : 'border-line'}`}/>
          {errors.productName && <p className="mt-1 text-xs text-danger">{errors.productName}</p>}
        </div>
        <div>
          <label htmlFor="product-category" className={labelClass}>Category</label>
          <input id="product-category" value={values.category} onChange={(event) => updateValue('category', event.target.value)} placeholder="e.g. Accessories" aria-invalid={Boolean(errors.category)} className={`${fieldClass} ${errors.category ? 'border-danger' : 'border-line'}`}/>
          {errors.category && <p className="mt-1 text-xs text-danger">{errors.category}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="cost-price" className={labelClass}>Cost price</label>
          <input id="cost-price" type="number" min="0" step="0.01" inputMode="decimal" value={values.costPrice} onChange={(event) => updateValue('costPrice', event.target.value)} placeholder="0.00" aria-invalid={Boolean(errors.costPrice || errors.prices)} className={`${fieldClass} ${errors.costPrice || errors.prices ? 'border-danger' : 'border-line'}`}/>
          {errors.costPrice && <p className="mt-1 text-xs text-danger">{errors.costPrice}</p>}
        </div>
        <div>
          <label htmlFor="selling-price" className={labelClass}>Selling price</label>
          <input id="selling-price" type="number" min="0" step="0.01" inputMode="decimal" value={values.sellingPrice} onChange={(event) => updateValue('sellingPrice', event.target.value)} placeholder="0.00" aria-invalid={Boolean(errors.sellingPrice || errors.prices)} className={`${fieldClass} ${errors.sellingPrice || errors.prices ? 'border-danger' : 'border-line'}`}/>
          {errors.sellingPrice && <p className="mt-1 text-xs text-danger">{errors.sellingPrice}</p>}
        </div>
        <div>
          <label htmlFor="stock-quantity" className={labelClass}>Stock quantity</label>
          <input id="stock-quantity" type="number" min="0" step="1" inputMode="numeric" value={values.stockQuantity} onChange={(event) => updateValue('stockQuantity', event.target.value)} placeholder="0" aria-invalid={Boolean(errors.stockQuantity)} className={`${fieldClass} ${errors.stockQuantity ? 'border-danger' : 'border-line'}`}/>
          {errors.stockQuantity && <p className="mt-1 text-xs text-danger">{errors.stockQuantity}</p>}
        </div>
      </div>
      {errors.prices && <p className="-mt-2 text-xs text-danger">{errors.prices}</p>}

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} disabled={isBusy} className={secondaryButtonClass}>Cancel</button>
        <button type="submit" disabled={isBusy} className={primaryButtonClass}>
          {isBusy && <Loader2Icon className="h-4 w-4 animate-spin"/>}
          {isUploading ? 'Uploading image...' : isSaving ? 'Saving...' : initial ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>;
}

export const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [query, setQuery] = useState('');
    const [form, setForm] = useState({ mode: 'closed' });
    const [toDelete, setToDelete] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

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

    const filteredProducts = useMemo(() => {
        const search = query.trim().toLowerCase();
        if (!search) return products;
        return products.filter((product) => product.productName.toLowerCase().includes(search) || product.category.toLowerCase().includes(search));
    }, [products, query]);

    const summary = useMemo(() => ({
        products: products.length,
        lowStock: products.filter((product) => product.stockQuantity <= 5).length,
        inventoryValue: products.reduce((total, product) => total + product.totalValue, 0),
        projectedProfit: products.reduce((total, product) => total + ((product.sellingPrice - product.costPrice) * product.stockQuantity), 0)
    }), [products]);

    const closeForm = () => {
        if (!isSaving) setForm({ mode: 'closed' });
    };

    const saveProduct = async (values) => {
        setIsSaving(true);
        try {
            if (form.mode === 'edit') {
                const response = await api.patch(`/inventory/update-product/${form.product.id}`, values);
                const updatedProduct = mapProduct(response.data.data.product);
                setProducts((current) => current.map((product) => product.id === updatedProduct.id ? updatedProduct : product));
                toast.success('Product updated successfully.');
            } else {
                const response = await api.post('/inventory/add-product', values);
                const newProduct = mapProduct(response.data.data.productData);
                setProducts((current) => [newProduct, ...current]);
                toast.success('Product added to inventory.');
            }
            setForm({ mode: 'closed' });
            return true;
        } catch (error) {
            handleApiError(error);
            return false;
        } finally {
            setIsSaving(false);
        }
    };

    const deleteProduct = async () => {
        if (!toDelete) return;
        setIsSaving(true);
        try {
            await api.delete(`/inventory/remove-product/${toDelete.id}`);
            setProducts((current) => current.filter((product) => product.id !== toDelete.id));
            setToDelete(null);
            toast.success('Product deleted successfully.');
        } catch (error) {
            handleApiError(error);
        } finally {
            setIsSaving(false);
        }
    };

    return <div className="space-y-5">
      <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <p className="text-sm font-medium text-primary">Inventory overview</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-fg">Know what is on your shelves</h2>
          <p className="mt-1 text-sm text-muted">Track prices, margins, and stock levels in one place.</p>
        </div>
        <button type="button" onClick={() => setForm({ mode: 'add' })} disabled={isLoading} className={primaryButtonClass}>
          <PackagePlusIcon className="h-4 w-4"/> Add product
        </button>
      </section>

      <section aria-label="Inventory summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Products" value={formatNumber(summary.products)} detail="Items in your catalog"/>
        <SummaryCard label="Inventory value" value={formatCurrency(summary.inventoryValue)} detail="At cost price"/>
        <SummaryCard label="Projected profit" value={formatCurrency(summary.projectedProfit)} detail="If current stock sells" positive/>
        <SummaryCard label="Needs attention" value={formatNumber(summary.lowStock)} detail="Low or out of stock" alert={summary.lowStock > 0}/>
      </section>

      <section className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="font-semibold text-fg">Product list</h2>
            <p className="mt-0.5 text-sm text-muted">{products.length} {products.length === 1 ? 'product' : 'products'} in inventory</p>
          </div>
          <label className="relative block sm:w-72">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"/>
            <span className="sr-only">Search products</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or categories" className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"/>
          </label>
        </div>

        {isLoading ? <div className="flex min-h-72 items-center justify-center text-muted"><Loader2Icon className="h-5 w-5 animate-spin"/></div> : products.length === 0 ? <EmptyState icon={BoxesIcon} title="Your inventory is empty" description="Add your first product to start tracking stock, pricing, and margins." action={<button type="button" onClick={() => setForm({ mode: 'add' })} className={primaryButtonClass}><PackagePlusIcon className="h-4 w-4"/> Add product</button>}/> : filteredProducts.length === 0 ? <EmptyState icon={SearchIcon} title="No matching products" description="Try a different product name or category." action={<button type="button" onClick={() => setQuery('')} className={secondaryButtonClass}>Clear search</button>}/> :
            <div className="overflow-x-auto">
              <div className="min-w-[920px]">
                <div className="grid grid-cols-[minmax(240px,2.3fr)_minmax(130px,1fr)_110px_115px_115px_110px_116px] gap-4 border-b border-line bg-canvas/45 px-5 py-3 text-xs font-medium uppercase tracking-wide text-muted">
                  <span>Product</span><span>Category</span><span>Cost</span><span>Sell price</span><span>Stock</span><span>Margin</span><span className="text-right">Actions</span>
                </div>
                <ul className="divide-y divide-line">
                  {filteredProducts.map((product) => <li key={product.id} className="grid grid-cols-[minmax(240px,2.3fr)_minmax(130px,1fr)_110px_115px_115px_110px_116px] items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2/50">
                    <div className="flex min-w-0 items-center gap-3">
                      <button type="button" onClick={() => setImagePreview(product)} className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-canvas ring-1 ring-line transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={`View ${product.productName} image`}>
                        <img src={product.productImage} alt="" className="h-full w-full object-cover"/>
                      </button>
                      <div className="min-w-0"><p className="truncate text-sm font-medium text-fg">{product.productName}</p><p className="mt-0.5 text-xs text-muted">Value: {formatCurrency(product.totalValue)}</p></div>
                    </div>
                    <span className="truncate text-sm text-muted">{product.category}</span>
                    <span className="text-sm text-fg">{formatCurrency(product.costPrice, { decimals: 2 })}</span>
                    <span className="text-sm font-medium text-fg">{formatCurrency(product.sellingPrice, { decimals: 2 })}</span>
                    <div><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${stockTone(product.stockQuantity)}`}>{product.stockQuantity} · {stockLabel(product.stockQuantity)}</span></div>
                    <span className={product.profitPercentage > 0 ? 'text-sm font-medium text-primary' : 'text-sm font-medium text-muted'}>{product.profitPercentage}%</span>
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => setForm({ mode: 'edit', product })} className="rounded-lg p-2 text-muted transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-label={`Edit ${product.productName}`} title="Edit product"><PencilIcon className="h-4 w-4"/></button>
                      <button type="button" onClick={() => setToDelete(product)} className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger" aria-label={`Delete ${product.productName}`} title="Delete product"><Trash2Icon className="h-4 w-4"/></button>
                    </div>
                  </li>)}
                </ul>
              </div>
            </div>}
      </section>

      <Modal open={form.mode !== 'closed'} onClose={closeForm} title={form.mode === 'edit' ? 'Edit product' : 'Add product'} description={form.mode === 'edit' ? 'Update the product details, price, or stock level.' : 'Upload a product image and add its pricing details.'}>
        {form.mode !== 'closed' && <ProductForm key={form.mode === 'edit' ? form.product.id : 'new'} initial={form.mode === 'edit' ? form.product : undefined} onSubmit={saveProduct} onCancel={closeForm} isSaving={isSaving}/>} 
      </Modal>

      <Modal open={toDelete !== null} onClose={() => !isSaving && setToDelete(null)} title="Delete product?" size="sm">
        <p className="text-sm text-muted"><span className="font-medium text-fg">{toDelete?.productName}</span> will be permanently removed from your inventory. This can’t be undone.</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setToDelete(null)} disabled={isSaving} className={secondaryButtonClass}>Cancel</button>
          <button type="button" onClick={deleteProduct} disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:cursor-not-allowed disabled:opacity-60">{isSaving && <Loader2Icon className="h-4 w-4 animate-spin"/>} Delete product</button>
        </div>
      </Modal>

      <Modal open={imagePreview !== null} onClose={() => setImagePreview(null)} title={imagePreview?.productName ?? 'Product image'} description="Click outside this window or use Escape to close." size="md">
        <div className="flex items-center justify-center rounded-xl bg-canvas p-2"><img src={imagePreview?.productImage} alt={imagePreview?.productName ?? 'Product'} className="max-h-[65vh] w-auto max-w-full rounded-lg object-contain"/></div>
      </Modal>
    </div>;
};

function SummaryCard({ label, value, detail, positive = false, alert = false }) {
    return <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight ${alert ? 'text-warning' : positive ? 'text-primary' : 'text-fg'}`}>{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </div>;
}

