'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { formatAddress, formatCurrency, formatDate } from '@/lib/format';
import {
  ArrowLeft,
  Store as StoreIcon,
  Edit3,
  Save,
  X,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Power,
} from 'lucide-react';

export default function StoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { refreshStores } = useStore();
  const [store, setStore] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    name: '',
    code: '',
    phone: '',
    email: '',
    taxRate: '0',
    currency: 'NGN',
    receiptFooter: 'Thank you for your business!',
    street: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/stores/${id}`, { noCache: true } as any);
      const payload = res.data.data || {};
      const s = payload.store || payload;
      setStore(s);
      setStats(payload.stats || s?.stats || null);
      const addr = typeof s?.address === 'object' && s?.address ? s.address : {};
      setForm({
        name: s?.name || '',
        code: s?.code || '',
        phone: s?.phone || '',
        email: s?.email || '',
        taxRate: String(s?.taxRate ?? 0),
        currency: s?.currency || 'NGN',
        receiptFooter: s?.receiptFooter || 'Thank you for your business!',
        street: typeof s?.address === 'string' ? s.address : (addr.street || ''),
        city: addr.city || '',
        state: addr.state || '',
        country: addr.country || '',
        zipCode: addr.zipCode || '',
        isActive: s?.isActive !== false,
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load store details');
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
      await api.put(`/stores/${id}`, {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        taxRate: Number(form.taxRate || 0),
        currency: form.currency.trim().toUpperCase() || 'NGN',
        receiptFooter: form.receiptFooter.trim() || 'Thank you for your business!',
        isActive: form.isActive,
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          country: form.country.trim(),
          zipCode: form.zipCode.trim(),
        },
      });
      setEditing(false);
      setNotice('Store details updated successfully.');
      await load();
      await refreshStores();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update store');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive() {
    setSaving(true);
    setError('');
    try {
      await api.put(`/stores/${id}`, { isActive: !store.isActive });
      setNotice(`Store ${store.isActive ? 'deactivated' : 'reactivated'} successfully.`);
      await load();
      await refreshStores();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update store status');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="card p-10 text-center text-gray-400">Loading store details…</div>;
  }

  if (!store) {
    return (
      <div className="card p-10 text-center space-y-3">
        <p className="text-red-600 font-medium">{error || 'Store not found'}</p>
        <Link href="/stores" className="btn-secondary inline-flex text-sm">
          <ArrowLeft size={15} /> Back to Stores
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/stores" className="btn-ghost p-2 rounded-xl border border-gray-200">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {store.name} {store.code && <span className="text-base font-mono text-gray-400">({store.code})</span>}
            </h1>
            <p className="text-sm text-gray-500">Branch configuration, contact & location details</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleToggleActive}
            disabled={saving}
            className={`btn-secondary text-sm ${store.isActive ? 'text-amber-700' : 'text-emerald-700'}`}
          >
            <Power size={15} /> {store.isActive ? 'Deactivate' : 'Reactivate'}
          </button>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="btn-primary text-sm">
              <Edit3 size={15} /> Edit Store
            </button>
          ) : (
            <button onClick={() => setEditing(false)} className="btn-secondary text-sm">
              <X size={15} /> Cancel
            </button>
          )}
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
              <label className="label">Store / Branch Name *</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Branch Code *</label>
              <input className="input uppercase font-mono" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Street Address</label>
              <input className="input" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="label">State / Province</label>
              <input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <label className="label">Country</label>
              <input className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
            <div>
              <label className="label">Postal / Zip Code</label>
              <input className="input" value={form.zipCode} onChange={(e) => setForm({ ...form, zipCode: e.target.value })} />
            </div>
            <div>
              <label className="label">Default Tax Rate (%)</label>
              <input className="input" type="number" min="0" max="100" step="0.1" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} />
            </div>
            <div>
              <label className="label">Currency</label>
              <input className="input uppercase" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Receipt Footer Message</label>
              <input className="input" value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary text-sm">
              <Save size={15} /> {saving ? 'Saving…' : 'Save Store Changes'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost text-sm">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <StoreIcon size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-gray-900">{store.name}</h2>
                <span className={`badge ${store.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {store.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {store.code && <p className="text-xs font-mono text-gray-500 mt-0.5">Code: {store.code}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Phone size={13} /> Phone</div>
              <div className="font-medium text-gray-900 mt-1">{store.phone || '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Mail size={13} /> Email</div>
              <div className="font-medium text-gray-900 mt-1">{store.email || '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 md:col-span-2">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><MapPin size={13} /> Full Address</div>
              <div className="font-medium text-gray-900 mt-1">{formatAddress(store.address)}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500">Tax Rate & Currency</div>
              <div className="font-medium text-gray-900 mt-1">{store.taxRate ?? 0}% · {store.currency || 'NGN'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500">Created On</div>
              <div className="font-medium text-gray-900 mt-1">{store.createdAt ? formatDate(store.createdAt) : '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 md:col-span-2">
              <div className="text-xs text-gray-500">Receipt Footer</div>
              <div className="font-medium text-gray-900 mt-1">{store.receiptFooter || 'Thank you for your business!'}</div>
            </div>
          </div>

          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                <div className="text-[11px] text-indigo-700 font-semibold">Total Revenue</div>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {formatCurrency(stats.revenue?.total || 0, store.currency || 'NGN')}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-[11px] text-emerald-700 font-semibold">This Month</div>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {formatCurrency(stats.revenue?.thisMonth || 0, store.currency || 'NGN')}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100">
                <div className="text-[11px] text-blue-700 font-semibold">Products / Stock</div>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {stats.products || 0} ({stats.inventory?.totalItems || 0} units)
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-100">
                <div className="text-[11px] text-amber-700 font-semibold">Staff / Transactions</div>
                <div className="text-base font-bold text-gray-900 mt-1">
                  {typeof stats.users === 'object' ? (stats.users?.total ?? 0) : (stats.users ?? 0)} staff ·{' '}
                  {typeof stats.transactions === 'object' ? (stats.transactions?.total ?? 0) : (stats.transactions ?? 0)} txns
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
