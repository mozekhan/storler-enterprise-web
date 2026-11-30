'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency } from '@/lib/format';
import { Search, Plus, Package, Trash2 } from 'lucide-react';

interface Product {
  _id: string;
  name: string;
  sku?: string;
  price: number;
  costPrice?: number;
  category?: string;
  stockQuantity?: number;
  isActive: boolean;
}

export default function ProductsPage() {
  const { activeBusiness } = useBusiness();
  const { activeStoreId } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', sku: '', price: '', costPrice: '', category: '', stockQuantity: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (!activeStoreId) {
      setProducts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params: any = { limit: 100 };
      if (search) params.search = search;
      const res = await api.get('/products', { params });
      setProducts(res.data.data?.products || res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [activeStoreId, search]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/products', {
        name: form.name,
        sku: form.sku || undefined,
        price: Number(form.price),
        costPrice: form.costPrice ? Number(form.costPrice) : undefined,
        category: form.category || undefined,
        stockQuantity: form.stockQuantity ? Number(form.stockQuantity) : undefined,
      });
      setForm({ name: '', sku: '', price: '', costPrice: '', category: '', stockQuantity: '' });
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your product catalog</p>
        </div>
        <button onClick={() => setCreating(!creating)} disabled={!activeStoreId} className="btn-primary text-sm">
          <Plus size={16} /> Add Product
        </button>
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
            <div><label className="label">Name *</label><input className="input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="label">SKU</label><input className="input" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} /></div>
            <div><label className="label">Selling Price *</label><input className="input" type="number" required min="0" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} /></div>
            <div><label className="label">Cost Price</label><input className="input" type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))} /></div>
            <div><label className="label">Category</label><input className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} /></div>
            <div><label className="label">Stock Quantity</label><input className="input" type="number" min="0" value={form.stockQuantity} onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))} /></div>
            <div className="md:col-span-2 flex gap-2">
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
                {['Product', 'SKU', 'Category', 'Price', 'Cost', 'Stock', 'Status', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  <Package size={40} className="mx-auto mb-2 opacity-30" />
                  No products found
                </td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="table-cell font-medium text-gray-900">{p.name}</td>
                    <td className="table-cell text-gray-500 font-mono text-xs">{p.sku || '—'}</td>
                    <td className="table-cell text-gray-500">{p.category || '—'}</td>
                    <td className="table-cell font-medium">{formatCurrency(p.price, currency)}</td>
                    <td className="table-cell text-gray-500">{p.costPrice ? formatCurrency(p.costPrice, currency) : '—'}</td>
                    <td className="table-cell">{p.stockQuantity ?? '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${p.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <button onClick={() => handleDelete(p._id)} disabled={deleting === p._id} className="p-1.5 hover:bg-red-50 text-red-500 rounded">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
