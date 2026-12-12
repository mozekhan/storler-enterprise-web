'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency } from '@/lib/format';
import ProductPricingEditor from '@/components/pricing/ProductPricingEditor';
import {
  ArrowLeft,
  Edit3,
  Save,
  X,
  Trash2,
  Power,
  Package,
  CheckCircle2,
  Store,
  Tag,
  Barcode,
} from 'lucide-react';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: '',
    brand: '',
    description: '',
    unitPrice: '',
    costPrice: '',
    taxRate: '',
    minStockLevel: '',
    maxStockLevel: '',
    unitOfMeasure: 'each',
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/products/${id}`);
      const p = res.data.data?.product || res.data.data;
      setProduct(p);
      setForm({
        name: p?.name || '',
        sku: p?.sku || '',
        barcode: p?.barcode || '',
        category: p?.category || '',
        brand: p?.brand || '',
        description: p?.description || '',
        unitPrice: String(p?.unitPrice ?? p?.price ?? ''),
        costPrice: String(p?.costPrice ?? ''),
        taxRate: String(p?.taxRate ?? 0),
        minStockLevel: String(p?.minStockLevel ?? 5),
        maxStockLevel: String(p?.maxStockLevel ?? 100),
        unitOfMeasure: p?.unitOfMeasure || 'each',
        isActive: p?.isActive !== false,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.put(`/products/${id}`, {
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        barcode: form.barcode.trim() || undefined,
        category: form.category.trim(),
        brand: form.brand.trim(),
        description: form.description.trim(),
        unitPrice: Number(form.unitPrice),
        costPrice: form.costPrice !== '' ? Number(form.costPrice) : 0,
        taxRate: form.taxRate !== '' ? Number(form.taxRate) : 0,
        minStockLevel: form.minStockLevel !== '' ? Number(form.minStockLevel) : 5,
        maxStockLevel: form.maxStockLevel !== '' ? Number(form.maxStockLevel) : 100,
        unitOfMeasure: form.unitOfMeasure || 'each',
        isActive: form.isActive,
      });
      setEditing(false);
      setNotice('Product updated successfully.');
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    if (!product) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.put(`/products/${id}`, { isActive: !product.isActive });
      setNotice(`Product ${product.isActive ? 'deactivated' : 'reactivated'} successfully.`);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change product status');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Permanently delete "${product?.name}"? This action cannot be undone.`)) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/products/${id}`);
      router.push('/products');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete product');
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="card p-10 text-center text-gray-400">Loading product…</div>;
  }

  if (!product) {
    return (
      <div className="card p-10 text-center space-y-3">
        <p className="text-red-600 font-medium">{error || 'Product not found'}</p>
        <Link href="/products" className="btn-secondary inline-flex text-sm">
          <ArrowLeft size={15} /> Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/products" className="btn-ghost p-2 rounded-xl border border-gray-200">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
              <span className={`badge ${product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                {product.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-sm text-gray-500 font-mono mt-0.5">SKU: {product.sku || '—'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleToggleActive}
            disabled={saving}
            className={`btn-secondary text-sm ${product.isActive ? 'text-amber-700' : 'text-emerald-700'}`}
          >
            <Power size={15} /> {product.isActive ? 'Deactivate' : 'Reactivate'}
          </button>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="btn-primary text-sm">
              <Edit3 size={15} /> Edit
            </button>
          ) : (
            <button onClick={() => setEditing(false)} className="btn-secondary text-sm">
              <X size={15} /> Cancel
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold transition"
          >
            <Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">{error}</div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Product Name *</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">SKU *</label>
              <input className="input font-mono uppercase" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} />
            </div>
            <div>
              <label className="label">Category *</label>
              <input className="input" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className="label">Brand</label>
              <input className="input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />
            </div>
            <div>
              <label className="label">Selling Price *</label>
              <input className="input" type="number" min="0.01" step="0.01" required value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} />
            </div>
            <div>
              <label className="label">Cost Price</label>
              <input className="input" type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} />
            </div>
            <div>
              <label className="label">Tax Rate (%)</label>
              <input className="input" type="number" min="0" step="0.01" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} />
            </div>
            <div>
              <label className="label">Barcode</label>
              <input className="input font-mono" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            </div>
            <div>
              <label className="label">Min Stock Level</label>
              <input className="input" type="number" min="0" value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} />
            </div>
            <div>
              <label className="label">Unit of Measure</label>
              <input className="input" value={form.unitOfMeasure} onChange={(e) => setForm({ ...form, unitOfMeasure: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Description</label>
              <textarea className="input min-h-[90px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary text-sm">
              <Save size={15} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost text-sm">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card p-5 flex flex-col items-center justify-center bg-gray-50/70">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="w-full max-h-64 object-contain rounded-xl bg-white p-2 border border-gray-100" />
            ) : (
              <div className="w-full h-52 rounded-xl bg-gray-100 flex flex-col items-center justify-center text-gray-400">
                <Package size={44} className="opacity-40 mb-2" />
                <span className="text-xs">No product image</span>
              </div>
            )}
          </div>

          <div className="card p-6 md:col-span-2 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                <div className="text-xs text-indigo-700 font-medium">Selling Price</div>
                <div className="text-lg font-bold text-gray-900 mt-1">
                  {formatCurrency(product.unitPrice ?? product.price ?? 0, currency)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                <div className="text-xs text-gray-500 font-medium">Cost Price</div>
                <div className="text-lg font-bold text-gray-900 mt-1">
                  {formatCurrency(product.costPrice || 0, currency)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-xs text-emerald-700 font-medium">Stock Qty</div>
                <div className="text-lg font-bold text-gray-900 mt-1">
                  {product.stockQuantity ?? product.inventory?.quantity ?? '—'} {product.unitOfMeasure || ''}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2 text-gray-600">
                <Store size={15} className="text-gray-400" />
                <span className="text-gray-500">Branch:</span>
                <span className="font-medium text-gray-900">{product.storeId?.name || '—'}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Tag size={15} className="text-gray-400" />
                <span className="text-gray-500">Category:</span>
                <span className="font-medium text-gray-900">{product.category || '—'}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Barcode size={15} className="text-gray-400" />
                <span className="text-gray-500">Barcode:</span>
                <span className="font-mono text-gray-900">{product.barcode || '—'}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <span className="text-gray-500">Tax Rate:</span>
                <span className="font-medium text-gray-900">{product.taxRate || 0}%</span>
              </div>
            </div>

            {product.description && (
              <div className="pt-3 border-t border-gray-100">
                <div className="text-xs font-semibold text-gray-500 uppercase mb-1">Description</div>
                <p className="text-sm text-gray-700 leading-relaxed">{product.description}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && product && (
        <ProductPricingEditor productId={id} currency={currency} onUpdated={load} />
      )}
    </div>
  );
}
