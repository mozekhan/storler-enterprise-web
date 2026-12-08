'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import {
  ArrowLeft,
  Building2,
  Edit3,
  Save,
  X,
  Globe,
  Mail,
  Phone,
  MapPin,
  Hash,
  CheckCircle2,
} from 'lucide-react';

export default function BusinessDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { refresh } = useBusiness();
  const [biz, setBiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    name: '',
    tradingName: '',
    category: '',
    currency: 'NGN',
    country: 'NG',
    slogan: '',
    registrationNumber: '',
    taxId: '',
    phone: '',
    email: '',
    website: '',
    address: '',
    logoUrl: '',
    brandColor: '#4F46E5',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/businesses/${id}`);
      const b = res.data.data?.business || res.data.data;
      setBiz(b);
      setForm({
        name: b?.name || '',
        tradingName: b?.tradingName || '',
        category: b?.category || b?.industry || '',
        currency: b?.currency || 'NGN',
        country: b?.country || 'NG',
        slogan: b?.slogan || b?.tagline || '',
        registrationNumber: b?.registrationNumber || b?.rcNumber || '',
        taxId: b?.taxId || b?.tin || '',
        phone: b?.phone || b?.contact?.phone || '',
        email: b?.email || b?.contact?.email || '',
        website: b?.website || b?.contact?.website || '',
        address:
          typeof b?.address === 'string'
            ? b.address
            : [b?.address?.street, b?.address?.city, b?.address?.state, b?.address?.country]
                .filter(Boolean)
                .join(', '),
        logoUrl: b?.logoUrl || b?.logo || '',
        brandColor: b?.brandColor || '#4F46E5',
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load business details');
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
      await api.put(`/businesses/${id}`, {
        name: form.name.trim(),
        tradingName: form.tradingName.trim() || undefined,
        category: form.category.trim() || undefined,
        currency: form.currency.trim().toUpperCase() || 'NGN',
        country: form.country.trim().toUpperCase() || 'NG',
        slogan: form.slogan.trim() || undefined,
        registrationNumber: form.registrationNumber.trim() || undefined,
        taxId: form.taxId.trim() || undefined,
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        website: form.website.trim() || undefined,
        address: form.address.trim() || undefined,
        logoUrl: form.logoUrl.trim() || undefined,
        brandColor: form.brandColor || '#4F46E5',
      });
      setEditing(false);
      setNotice('Business details updated successfully.');
      await load();
      await refresh?.();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update business');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="card p-10 text-center text-gray-400">Loading business details…</div>;
  }

  if (!biz) {
    return (
      <div className="card p-10 text-center space-y-3">
        <p className="text-red-600 font-medium">{error || 'Business not found'}</p>
        <Link href="/businesses" className="btn-secondary inline-flex text-sm">
          <ArrowLeft size={15} /> Back to Businesses
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/businesses" className="btn-ghost p-2 rounded-xl border border-gray-200">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{biz.name}</h1>
            <p className="text-sm text-gray-500">Business profile, tax & branding details</p>
          </div>
        </div>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="btn-primary text-sm">
            <Edit3 size={15} /> Edit Business
          </button>
        ) : (
          <button onClick={() => setEditing(false)} className="btn-secondary text-sm">
            <X size={15} /> Cancel
          </button>
        )}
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
        <form onSubmit={handleSave} className="card p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Business Name *</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Trading / DBA Name</label>
              <input className="input" value={form.tradingName} onChange={(e) => setForm({ ...form, tradingName: e.target.value })} />
            </div>
            <div>
              <label className="label">Industry / Category</label>
              <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Retail, Pharmacy, Electronics" />
            </div>
            <div>
              <label className="label">Slogan / Tagline</label>
              <input className="input" value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} />
            </div>
            <div>
              <label className="label">Currency</label>
              <input className="input uppercase" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div>
              <label className="label">Country Code</label>
              <input className="input uppercase" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
            </div>
            <div>
              <label className="label">Registration / RC Number</label>
              <input className="input" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
            </div>
            <div>
              <label className="label">Tax ID / TIN</label>
              <input className="input" value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Website</label>
              <input className="input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" />
            </div>
            <div>
              <label className="label">Brand Color</label>
              <div className="flex items-center gap-2">
                <input type="color" className="h-10 w-12 rounded-lg border border-gray-200 cursor-pointer" value={form.brandColor} onChange={(e) => setForm({ ...form, brandColor: e.target.value })} />
                <input className="input font-mono" value={form.brandColor} onChange={(e) => setForm({ ...form, brandColor: e.target.value })} />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="label">Head Office Address</label>
              <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="label">Logo URL</label>
              <input className="input" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://..." />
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
        <div className="card p-6 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-gray-100">
            {form.logoUrl ? (
              <img src={form.logoUrl} alt={biz.name} className="w-16 h-16 rounded-2xl object-contain border border-gray-200 bg-white p-1.5" />
            ) : (
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: form.brandColor }}>
                <Building2 size={28} />
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-gray-900">{biz.name}</h2>
              {form.tradingName && <p className="text-xs text-gray-500">Trading as: {form.tradingName}</p>}
              {form.slogan && <p className="text-sm text-indigo-600 mt-0.5 italic">{form.slogan}</p>}
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="badge bg-indigo-50 text-indigo-700">{form.currency}</span>
                <span className="badge bg-gray-100 text-gray-700">{form.category || 'General'}</span>
                {biz.slug && <span className="badge bg-slate-100 text-slate-600 font-mono">{biz.slug}</span>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Mail size={13} /> Email</div>
              <div className="font-medium text-gray-900 mt-1">{form.email || '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Phone size={13} /> Phone</div>
              <div className="font-medium text-gray-900 mt-1">{form.phone || '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Globe size={13} /> Website</div>
              <div className="font-medium text-gray-900 mt-1">{form.website || '—'}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><Hash size={13} /> RC / Tax ID</div>
              <div className="font-medium text-gray-900 mt-1">
                {form.registrationNumber || '—'} {form.taxId ? `• TIN: ${form.taxId}` : ''}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 md:col-span-2">
              <div className="text-xs text-gray-500 flex items-center gap-1.5"><MapPin size={13} /> Head Office Address</div>
              <div className="font-medium text-gray-900 mt-1">{form.address || '—'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
