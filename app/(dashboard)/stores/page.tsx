'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { Plus, MapPin, Store as StoreIcon, CheckCircle } from 'lucide-react';

interface Store {
  _id: string;
  name: string;
  code?: string;
  address?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export default function StoresPage() {
  const { activeBusiness } = useBusiness();
  const { activeStore, setActiveStore, refreshStores } = useStore();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', phone: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/stores', { params: { limit: 100 } });
      setStores(res.data.data?.stores || res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load stores');
    } finally {
      setLoading(false);
    }
  }, [activeBusiness]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/stores', form);
      setForm({ name: '', address: '', phone: '' });
      setCreating(false);
      await load();
      await refreshStores();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create store');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stores</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your business locations and select active store</p>
        </div>
        <button onClick={() => setCreating(!creating)} className="btn-primary text-sm">
          <Plus size={16} /> Add Store
        </button>
      </div>

      {creating && (
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">New Store</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div><label className="label">Store Name *</label><input className="input" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} /></div>
            <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create Store'}</button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <div key={i} className="card p-6 animate-pulse h-32 bg-gray-100" />)
        ) : stores.length === 0 ? (
          <div className="col-span-3 card p-8 text-center text-gray-400">
            <StoreIcon size={40} className="mx-auto mb-3 opacity-30" />
            <p>No stores yet. Create your first store above.</p>
          </div>
        ) : (
          stores.map((s) => (
            <div
              key={s._id}
              onClick={() => setActiveStore(s)}
              className={`card p-5 cursor-pointer transition-all ${activeStore?._id === s._id ? 'ring-2 ring-blue-500' : 'hover:shadow-md'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg"><StoreIcon size={20} className="text-blue-600" /></div>
                  <div>
                    <div className="font-semibold text-gray-900">{s.name}</div>
                    <div className={`text-xs mt-0.5 ${s.isActive ? 'text-green-600' : 'text-red-500'}`}>
                      {s.isActive ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                </div>
                {activeStore?._id === s._id && <CheckCircle size={18} className="text-blue-500 shrink-0" />}
              </div>
              {s.address && <div className="flex items-center gap-1.5 mt-3 text-xs text-gray-500"><MapPin size={12} />{s.address}</div>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
