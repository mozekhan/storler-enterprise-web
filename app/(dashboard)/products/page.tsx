'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import { formatCurrency } from '@/lib/format';
import {
  Search,
  Plus,
  Package,
  Trash2,
  Sparkles,
  Upload,
  Check,
  RotateCcw,
  RefreshCw,
  X,
  Image as ImageIcon,
  Eye,
  Power,
} from 'lucide-react';

interface Product {
  _id: string;
  name: string;
  sku?: string;
  unitPrice?: number;
  price?: number;
  costPrice?: number;
  category?: string;
  description?: string;
  stockQuantity?: number;
  isActive: boolean;
  imageUrl?: string;
  originalImageUrl?: string;
  enhancedImageUrl?: string;
  activeImageVersion?: 'NONE' | 'ORIGINAL' | 'ENHANCED';
  processingStatus?: string;
  enhancementStyle?: string;
}

const STUDIO_STYLES = [
  'AUTO STUDIO',
  'CLEAN WHITE',
  'PREMIUM STUDIO',
  'NATURAL LIGHTING',
  'LIFESTYLE',
  'FUTURISTIC',
  'ADVERT POSTER',
  'LUXURY EDITORIAL',
  'NEON CYBER',
  'MINIMALIST PEDESTAL',
  'OUTDOOR SUNLIGHT',
  'SOCIAL MEDIA READY',
];

export default function ProductsPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId, setActiveStore } = useStore();
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', sku: '', price: '', costPrice: '', category: '', stockQuantity: '' });
  const [productFieldDefs, setProductFieldDefs] = useState<any[]>([]);
  const [pricingFieldDefs, setPricingFieldDefs] = useState<any[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [customPricingValues, setCustomPricingValues] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!activeBusiness) return;
    Promise.all([
      api.get('/product-field-config/product').catch(() => null),
      api.get('/product-field-config/pricing').catch(() => null),
    ]).then(([prodRes, priceRes]) => {
      const pFields = (prodRes?.data?.data?.fields || []).filter((f: any) => !f.isSystem && f.visible !== false);
      const prFields = (priceRes?.data?.data?.fields || []).filter((f: any) => !f.isSystem && f.visible !== false);
      setProductFieldDefs(pFields);
      setPricingFieldDefs(prFields);
    });
  }, [activeBusiness]);

  // Studio modal state
  const [studioProduct, setStudioProduct] = useState<Product | null>(null);
  const [studioStyle, setStudioStyle] = useState('AUTO STUDIO');
  const [studioUploading, setStudioUploading] = useState(false);
  const [studioJob, setStudioJob] = useState<any>(null);
  const [studioNotice, setStudioNotice] = useState('');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page, limit: 20, storeId: storeFilter };
      if (search) params.search = search;
      const res = await api.get('/products', { params });
      setProducts(res.data.data?.products || res.data.data || []);
      const pg = res.data.data?.pagination || res.data.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, storeFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [storeFilter, search]);

  async function handleToggleActive(p: Product) {
    try {
      await api.put(`/products/${p._id}`, { isActive: !p.isActive });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update product status');
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/products', {
        name: form.name,
        sku: form.sku || undefined,
        unitPrice: Number(form.price),
        costPrice: form.costPrice ? Number(form.costPrice) : undefined,
        category: form.category || 'General Merchandise',
        initialQuantity: form.stockQuantity ? Number(form.stockQuantity) : 0,
        customFields: Object.fromEntries(
          Object.entries(customFieldValues).filter(([, v]) => v !== '' && v !== undefined && v !== null),
        ),
        customPricing: Object.fromEntries(
          Object.entries(customPricingValues).filter(([, v]) => v !== '' && v !== undefined && v !== null),
        ),
      });
      setForm({ name: '', sku: '', price: '', costPrice: '', category: '', stockQuantity: '' });
      setCustomFieldValues({});
      setCustomPricingValues({});
      setCreating(false);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create product');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeleting(id);
    setError('');
    try {
      await api.delete(`/products/${id}`);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete product');
    } finally {
      setDeleting(null);
    }
  }

  function openStudio(product: Product) {
    if (pollRef.current) clearInterval(pollRef.current);
    setStudioProduct(product);
    setStudioStyle(product.enhancementStyle || 'AUTO STUDIO');
    setStudioJob(null);
    setStudioNotice('');
  }

  function pollJobStatus(jobId: string) {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get(`/v1/product-studio/jobs/${jobId}`);
        const job = res.data.data;
        setStudioJob(job);
        if (job.status === 'COMPLETED') {
          if (pollRef.current) clearInterval(pollRef.current);
          setStudioProduct((prev) =>
            prev
              ? {
                  ...prev,
                  enhancedImageUrl: job.enhancedImageUrl,
                  processingStatus: 'COMPLETED',
                }
              : null,
          );
          setStudioNotice('AI Product Studio image ready. Compare Before/After and approve.');
          load();
        } else if (job.status === 'FAILED' || job.status === 'CANCELLED') {
          if (pollRef.current) clearInterval(pollRef.current);
          setStudioNotice(job.errorMessage || `Job ${job.status}`);
        }
      } catch {
        // Retry silently
      }
    }, 1500);
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !studioProduct) return;
    setStudioUploading(true);
    setStudioNotice('');
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('productId', studioProduct._id);
      formData.append('style', studioStyle);
      formData.append('category', studioProduct.category || '');
      formData.append('productName', studioProduct.name);

      const res = await api.post('/v1/product-studio/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data.data;
      setStudioProduct((prev) =>
        prev
          ? {
              ...prev,
              originalImageUrl: data.originalImageUrl,
              imageUrl: prev.imageUrl || data.originalImageUrl,
              activeImageVersion: prev.activeImageVersion === 'ENHANCED' ? 'ENHANCED' : 'ORIGINAL',
            }
          : null,
      );
      setStudioJob(data.job);
      if (data.aiQueued && data.job?._id) {
        setStudioNotice('Photo uploaded! Enhancing image in Storler AI Product Studio…');
        pollJobStatus(data.job._id);
      } else if (data.aiIneligibleReason) {
        setStudioNotice(data.aiIneligibleReason);
      }
      load();
    } catch (err: any) {
      setStudioNotice(err.response?.data?.message || 'Image upload failed');
    } finally {
      setStudioUploading(false);
    }
  }

  async function handleRegenerate() {
    if (!studioProduct) return;
    setStudioUploading(true);
    setStudioNotice('');
    try {
      const res = await api.post('/v1/product-studio/reprocess', {
        productId: studioProduct._id,
        style: studioStyle,
      });
      setStudioJob(res.data.data);
      setStudioNotice(`Regenerating in ${studioStyle}…`);
      pollJobStatus(res.data.data._id);
    } catch (err: any) {
      setStudioNotice(err.response?.data?.message || 'Regeneration failed');
    } finally {
      setStudioUploading(false);
    }
  }

  async function handleApprove() {
    if (!studioProduct) return;
    try {
      const res = await api.post('/v1/product-studio/approve', {
        productId: studioProduct._id,
        jobId: studioJob?._id,
      });
      const updated = res.data.data?.product;
      if (updated) setStudioProduct(updated);
      setStudioNotice('Enhanced studio photo approved as live catalogue & POS image!');
      load();
    } catch (err: any) {
      setStudioNotice(err.response?.data?.message || 'Failed to approve image');
    }
  }

  async function handleRestoreOriginal() {
    if (!studioProduct) return;
    try {
      const res = await api.post('/v1/product-studio/restore-original', { productId: studioProduct._id });
      setStudioProduct(res.data.data);
      setStudioNotice('Restored original uploaded product photo.');
      load();
    } catch (err: any) {
      setStudioNotice(err.response?.data?.message || 'Restore failed');
    }
  }

  async function handleDeleteStudioImages() {
    if (!studioProduct) return;
    try {
      const res = await api.delete(`/v1/product-studio/products/${studioProduct._id}/images?scope=all`);
      setStudioProduct(res.data.data);
      setStudioJob(null);
      setStudioNotice('Removed product images.');
      load();
    } catch (err: any) {
      setStudioNotice(err.response?.data?.message || 'Delete failed');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products & AI Product Studio</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your catalog and studio-grade product visuals</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StoreFilterSelect
            includeAll
            allLabel="All Stores"
            value={storeFilter}
            onChange={(id) => {
              setStoreFilter(id);
              if (id !== 'all') {
                const s = stores.find((x) => x._id === id);
                if (s) setActiveStore(s);
              }
            }}
          />
          <Link href="/products/fields" className="btn-ghost border border-gray-200 text-sm">
            Custom Fields
          </Link>
          <button onClick={() => setCreating(!creating)} disabled={!activeStoreId} className="btn-primary text-sm">
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {!activeStoreId && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          Select or create a store first to view and manage products.
        </div>
      )}

      {creating && (
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">New Product</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="label">Product Name *</label><input className="input" required placeholder="Full product name shown on receipts & catalogues (e.g. Nike Air Max 90)" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="label">SKU / Item Code *</label><input className="input" required placeholder="Unique inventory code or barcode (e.g. NIK-AM90-42)" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value.toUpperCase() }))} /></div>
            <div><label className="label">Selling Price *</label><input className="input" type="number" required min="0.01" step="0.01" placeholder="Standard retail selling price per unit (e.g. 25000)" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} /></div>
            <div><label className="label">Cost Price</label><input className="input" type="number" min="0" step="0.01" placeholder="Purchase / landed cost per unit for profit tracking (e.g. 18000)" value={form.costPrice} onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))} /></div>
            <div><label className="label">Category *</label><input className="input" required placeholder="Product group for filtering & AI Studio (e.g. Cosmetics, Electronics)" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} /></div>
            <div><label className="label">Initial Stock Quantity</label><input className="input" type="number" min="0" placeholder="Opening stock units currently available in this store (e.g. 50)" value={form.stockQuantity} onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))} /></div>

            {productFieldDefs.length > 0 && (
              <>
                <div className="md:col-span-2 pt-2 border-t border-gray-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">Custom Product Fields</h3>
                </div>
                {productFieldDefs.map((field) => (
                  <div key={field.key}>
                    <label className="label">
                      {field.label} {field.required ? '*' : ''}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        className="input"
                        required={field.required}
                        value={customFieldValues[field.key] ?? ''}
                        onChange={(e) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      >
                        <option value="">{field.description || `Select ${field.label}`}</option>
                        {(field.options || []).map((opt: string) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : field.type === 'boolean' || field.type === 'checkbox' ? (
                      <label className="inline-flex items-center gap-2 text-sm text-gray-700 mt-1">
                        <input
                          type="checkbox"
                          checked={Boolean(customFieldValues[field.key])}
                          onChange={(e) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: e.target.checked }))}
                        />
                        <span>{field.description || `Enable ${field.label}`}</span>
                      </label>
                    ) : (
                      <input
                        className="input"
                        type={['number', 'decimal', 'currency'].includes(field.type) ? 'number' : field.type === 'date' ? 'date' : field.type === 'url' ? 'url' : 'text'}
                        step={field.type === 'decimal' || field.type === 'currency' ? '0.01' : undefined}
                        required={field.required}
                        placeholder={field.description || `Enter ${field.label} (${field.type})`}
                        value={customFieldValues[field.key] ?? ''}
                        onChange={(e) => setCustomFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </>
            )}

            {pricingFieldDefs.length > 0 && (
              <>
                <div className="md:col-span-2 pt-2 border-t border-gray-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">Custom Pricing Tiers</h3>
                </div>
                {pricingFieldDefs.map((field) => (
                  <div key={field.key}>
                    <label className="label">
                      {field.label} {field.required ? '*' : ''}
                    </label>
                    <input
                      className="input"
                      type={['number', 'decimal', 'currency'].includes(field.type) ? 'number' : 'text'}
                      step={field.type === 'decimal' || field.type === 'currency' ? '0.01' : undefined}
                      min={field.type === 'currency' || field.type === 'decimal' ? '0' : undefined}
                      required={field.required}
                      placeholder={field.description || `Enter ${field.label} amount`}
                      value={customPricingValues[field.key] ?? ''}
                      onChange={(e) => setCustomPricingValues((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  </div>
                ))}
              </>
            )}

            <div className="md:col-span-2 flex gap-2 pt-2">
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Product'}</button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
        <input className="input pl-9" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Image', 'Product', 'SKU', 'Category', 'Price', 'Cost', 'Stock', 'Status', 'Studio & Actions'].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">
                  <Package size={40} className="mx-auto mb-2 opacity-30" />
                  No products found
                </td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="w-11 h-11 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-contain" />
                        ) : (
                          <ImageIcon size={16} className="text-gray-300" />
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <Link href={`/products/${p._id}`} className="font-medium text-gray-900 hover:text-indigo-600 transition">
                        {p.name}
                      </Link>
                      {(p as any).storeId?.name && (
                        <div className="text-[11px] text-gray-400">{(p as any).storeId.name}</div>
                      )}
                      {p.activeImageVersion === 'ENHANCED' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded mt-0.5">
                          <Sparkles size={10} /> AI Studio
                        </span>
                      )}
                    </td>
                    <td className="table-cell text-gray-500 font-mono text-xs">{p.sku || '—'}</td>
                    <td className="table-cell text-gray-500">{p.category || '—'}</td>
                    <td className="table-cell font-medium">{formatCurrency(p.unitPrice ?? p.price ?? 0, currency)}</td>
                    <td className="table-cell text-gray-500">{p.costPrice ? formatCurrency(p.costPrice, currency) : '—'}</td>
                    <td className="table-cell">{p.stockQuantity ?? '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${p.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <ActionButtonGroup className="justify-start">
                        <ActionButton
                          variant="view"
                          href={`/products/${p._id}`}
                          title="View & Edit Product"
                        >
                          <Eye size={18} />
                        </ActionButton>
                        <ActionButton
                          variant={p.isActive ? 'deactivate' : 'activate'}
                          onClick={() => handleToggleActive(p)}
                          title={p.isActive ? 'Deactivate Product' : 'Reactivate Product'}
                        >
                          <Power size={18} />
                        </ActionButton>
                        <button
                          type="button"
                          onClick={() => openStudio(p)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[10px] border border-indigo-200/80 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap"
                          title="Open AI Product Studio"
                        >
                          <Sparkles size={16} /> Studio
                        </button>
                        <ActionButton
                          variant="delete"
                          onClick={() => handleDelete(p._id)}
                          loading={deleting === p._id}
                          title="Delete Product"
                        >
                          <Trash2 size={18} />
                        </ActionButton>
                      </ActionButtonGroup>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          totalPages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>

      {/* AI Product Studio Modal — responsive fit-to-screen */}
      {studioProduct && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-gray-200 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles size={18} className="text-primary shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base truncate">Storler AI Product Studio</h3>
                  <p className="text-xs text-gray-500 truncate">{studioProduct.name} • {studioProduct.category || 'General'}</p>
                </div>
              </div>
              <button onClick={() => setStudioProduct(null)} className="p-2 rounded-lg hover:bg-gray-100 shrink-0">
                <X size={18} />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
              {/* Upload + Style bar */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-indigo-50/60 border border-indigo-100 rounded-xl p-3 sm:p-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="text-xs font-semibold text-gray-700">Enhancement Style ({STUDIO_STYLES.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDIO_STYLES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStudioStyle(st)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                          studioStyle === st ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-700 border border-gray-200 hover:border-indigo-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="btn-primary text-xs cursor-pointer shrink-0 self-start">
                  <Upload size={14} /> {studioUploading ? 'Uploading…' : 'Upload / Replace Photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic"
                    className="hidden"
                    disabled={studioUploading}
                    onChange={handleFileSelect}
                  />
                </label>
              </div>

              {studioNotice && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-blue-800 font-medium">
                  {studioNotice}
                </div>
              )}

              {/* Before / After comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="border border-gray-200 rounded-xl p-3 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-600">Original Upload</span>
                    {studioProduct.activeImageVersion === 'ORIGINAL' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-800">ACTIVE</span>
                    )}
                  </div>
                  <div className="h-44 sm:h-52 bg-white rounded-lg border border-gray-100 flex items-center justify-center overflow-hidden">
                    {studioProduct.originalImageUrl || studioProduct.imageUrl ? (
                      <img src={studioProduct.originalImageUrl || studioProduct.imageUrl} alt="Original" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400">No photo uploaded yet</span>
                    )}
                  </div>
                </div>

                <div className="border border-indigo-200 rounded-xl p-3 bg-indigo-50/40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-indigo-700">AI Studio Enhanced (1200x1200)</span>
                    {studioProduct.activeImageVersion === 'ENHANCED' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">ACTIVE</span>
                    )}
                  </div>
                  <div className="h-44 sm:h-52 bg-white rounded-lg border border-indigo-100 flex items-center justify-center overflow-hidden">
                    {studioJob?.status && ['PENDING', 'UPLOADED', 'ANALYZING', 'PROCESSING'].includes(studioJob.status) ? (
                      <span className="text-xs font-semibold text-indigo-600 animate-pulse">Processing: {studioJob.status}…</span>
                    ) : studioProduct.enhancedImageUrl ? (
                      <img src={studioProduct.enhancedImageUrl} alt="Enhanced" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-400 text-center px-3">Upload or regenerate to preview studio output</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Studio Action Controls Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t border-gray-100 bg-gray-50/70 shrink-0">
              <div className="flex flex-wrap gap-2">
                {studioProduct.enhancedImageUrl && studioProduct.activeImageVersion !== 'ENHANCED' && (
                  <button onClick={handleApprove} className="btn-primary bg-emerald-600 hover:bg-emerald-700 text-xs">
                    <Check size={14} /> Approve & Use Studio Image
                  </button>
                )}
                {(studioProduct.originalImageUrl || studioProduct.imageUrl) && (
                  <button onClick={handleRegenerate} disabled={studioUploading} className="btn-ghost border border-indigo-200 bg-white text-indigo-700 text-xs">
                    <RefreshCw size={14} /> Regenerate ({studioStyle})
                  </button>
                )}
                {studioProduct.activeImageVersion === 'ENHANCED' && studioProduct.originalImageUrl && (
                  <button onClick={handleRestoreOriginal} className="btn-ghost border border-gray-200 bg-white text-xs">
                    <RotateCcw size={14} /> Restore Original
                  </button>
                )}
              </div>
              {(studioProduct.originalImageUrl || studioProduct.imageUrl || studioProduct.enhancedImageUrl) && (
                <button onClick={handleDeleteStudioImages} className="btn-ghost text-red-600 hover:bg-red-50 text-xs">
                  <Trash2 size={14} /> Delete Image
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
