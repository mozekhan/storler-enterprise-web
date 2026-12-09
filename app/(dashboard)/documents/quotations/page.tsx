'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import { formatCurrency } from '@/lib/format';
import {
  FileText,
  Plus,
  FileDown,
  Share2,
  ArrowRightCircle,
  Check,
  XCircle,
  Crown,
  Search,
  RefreshCw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export default function QuotationsPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId } = useStore();
  const { hasFeature, loading: subLoading } = useSubscription();
  const hasQtFeature = hasFeature('quotationManagement');
  const [entitled, setEntitled] = useState<boolean | null>(null);
  const [dash, setDash] = useState<any>(null);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [sharedUrl, setSharedUrl] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: 'Sales Quotation',
    storeId: '',
    selectedTemplateId: 'QT_CLASSIC_PROFESSIONAL',
    customerId: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    expiryDays: '14',
    discountType: 'NONE',
    discountValue: '0',
    deliveryFee: '0',
    notes: '',
    items: [] as Array<{ productId: string; name: string; quantity: number; unitPrice: number; taxRate: number }>,
  });

  useEffect(() => {
    if (activeStoreId && !form.storeId) {
      setForm((f) => ({ ...f, storeId: activeStoreId }));
    }
  }, [activeStoreId, form.storeId]);

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (subLoading) return;
    setEntitled(hasQtFeature);
    if (!hasQtFeature) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [dashRes, qRes, pRes, cRes, tplRes] = await Promise.all([
        api.get('/v1/quotations/dashboard'),
        api.get('/v1/quotations', {
          params: {
            page,
            limit: 15,
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(search ? { search } : {}),
            ...(storeFilter !== 'all' ? { storeId: storeFilter } : {}),
          },
        }),
        api.get('/products', { params: { limit: 100 } }),
        api.get('/customers', { params: { limit: 100 } }).catch(() => ({ data: { data: [] } })),
        api.get('/v1/document-design/templates', { params: { documentType: 'QUOTATION' } }).catch(() => ({ data: { data: { all: [] } } })),
      ]);
      setDash(dashRes.data.data);
      setQuotations(qRes.data.data || []);
      const pg = qRes.data.pagination || qRes.data.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 15 });
      setProducts(pRes.data.data?.products || pRes.data.data || []);
      setCustomers(cRes.data.data?.customers || cRes.data.data || []);
      const allTpls = tplRes.data.data?.all || [];
      setAvailableTemplates(allTpls);
      const defTpl = allTpls.find((t: any) => t.isDefault) || allTpls[0];
      if (defTpl) {
        setForm((f) => ({
          ...f,
          selectedTemplateId: f.selectedTemplateId === 'QT_CLASSIC_PROFESSIONAL' ? (defTpl._id || defTpl.code) : f.selectedTemplateId,
        }));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load quotations');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, storeFilter, page, subLoading, hasQtFeature]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search, storeFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  function addProductRow(productId: string) {
    const prod = products.find((p) => p._id === productId);
    if (!prod) return;
    setForm((f) => ({
      ...f,
      items: [
        ...f.items,
        {
          productId: prod._id,
          name: prod.name,
          quantity: 1,
          unitPrice: prod.unitPrice ?? prod.price ?? 0,
          taxRate: prod.taxRate || 0,
        },
      ],
    }));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (form.items.length === 0) {
      setError('Add at least one line item to issue a quotation.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const expiryDate = new Date(Date.now() + Number(form.expiryDays || 14) * 86400000).toISOString();
      await api.post('/v1/quotations', {
        title: form.title,
        storeId: form.storeId || activeStoreId || undefined,
        selectedTemplateId: form.selectedTemplateId,
        customerId: form.customerId || undefined,
        customerName: form.customerName || undefined,
        customerEmail: form.customerEmail || undefined,
        customerPhone: form.customerPhone || undefined,
        expiryDate,
        discountType: form.discountType,
        discountValue: Number(form.discountValue || 0),
        deliveryFee: Number(form.deliveryFee || 0),
        notes: form.notes,
        issueNow: true,
        items: form.items,
      });
      setCreating(false);
      setForm({
        title: 'Sales Quotation',
        storeId: activeStoreId || '',
        selectedTemplateId: availableTemplates.find((t: any) => t.isDefault)?._id || 'QT_CLASSIC_PROFESSIONAL',
        customerId: '',
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        expiryDays: '14',
        discountType: 'NONE',
        discountValue: '0',
        deliveryFee: '0',
        notes: '',
        items: [],
      });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create quotation');
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf(q: any) {
    setBusyId(q._id);
    try {
      const res = await api.get(`/v1/quotations/${q._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${q.quotationNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.message || 'PDF download failed');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConvert(q: any) {
    if (!confirm(`Convert ${q.quotationNumber} into a live Storler sales transaction? Inventory & sales workflow will be initiated.`)) return;
    setBusyId(q._id);
    setError('');
    setSharedUrl('');
    try {
      const qStoreId = typeof q.storeId === 'object' ? q.storeId?._id : q.storeId;
      const res = await api.post(`/v1/quotations/${q._id}/convert`, {
        ...(qStoreId ? { storeId: qStoreId } : {}),
      });
      const tx = res.data.data?.transaction;
      setNotice(`Converted ${q.quotationNumber} → Transaction ${tx?.transactionNumber || ''}`);
      if (tx?._id) {
        setSharedUrl(`/transactions/${tx._id}`);
      }
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Conversion failed');
    } finally {
      setBusyId(null);
    }
  }

  if (entitled === false) {
    return (
      <div className="card p-8 max-w-2xl mx-auto text-center space-y-4">
        <Crown className="mx-auto text-amber-500" size={40} />
        <h1 className="text-xl font-bold text-gray-900">Quotation Management System (Enterprise)</h1>
        <p className="text-sm text-gray-600">
          Prepare branded proforma quotations, share live customer acceptance links, track conversion pipelines, and convert approved quotes to POS transactions in one click. Upgrade to Enterprise to unlock.
        </p>
        <Link href="/subscription" className="btn-primary inline-flex">
          Upgrade to Enterprise
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quotation Management</h1>
          <p className="text-sm text-gray-500 mt-1">Create customer proposals, export PDFs, and convert approved quotes to sales</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} allLabel="All Stores" />
          <Link href="/documents/studio?type=QUOTATION" className="btn-secondary text-sm">
            <Sparkles size={15} /> Open Design Studio
          </Link>
          <button onClick={() => setCreating(!creating)} className="btn-primary text-sm">
            <Plus size={16} /> New Quotation
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {dash?.summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4">
            <div className="text-xs font-semibold text-gray-500">Total Quoted</div>
            <div className="text-xl font-bold text-gray-900 mt-1">{formatCurrency(dash.summary.totalValue, currency)}</div>
            <div className="text-xs text-gray-500 mt-0.5">{dash.summary.totalCount} quotations</div>
          </div>
          <div className="card p-4">
            <div className="text-xs font-semibold text-gray-500">Open Pipeline</div>
            <div className="text-xl font-bold text-primary mt-1">{formatCurrency(dash.summary.pendingValue, currency)}</div>
            <div className="text-xs text-gray-500 mt-0.5">{dash.summary.pendingCount} active quotes</div>
          </div>
          <div className="card p-4">
            <div className="text-xs font-semibold text-gray-500">Converted Revenue</div>
            <div className="text-xl font-bold text-emerald-600 mt-1">{formatCurrency(dash.summary.convertedValue, currency)}</div>
            <div className="text-xs text-gray-500 mt-0.5">{dash.summary.convertedCount} converted</div>
          </div>
          <div className="card p-4">
            <div className="text-xs font-semibold text-gray-500">Conversion Rate</div>
            <div className="text-xl font-bold text-gray-900 mt-1">{dash.summary.conversionRatePercent}%</div>
            <div className="text-xs text-gray-500 mt-0.5">{dash.summary.expiredCount} expired • {dash.summary.rejectedCount} rejected</div>
          </div>
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800 flex flex-wrap items-center justify-between gap-2">
          <span className="break-all">{notice}</span>
          {sharedUrl && (
            sharedUrl.startsWith('/transactions/') ? (
              <Link
                href={sharedUrl}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition shrink-0"
              >
                <ArrowRightCircle size={13} /> Open Transaction
              </Link>
            ) : (
              <a
                href={sharedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition shrink-0"
              >
                <ExternalLink size={13} /> Open Customer Link
              </a>
            )
          )}
        </div>
      )}
      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}

      {creating && (
        <div className="card p-6 space-y-4">
          <h2 className="font-bold text-gray-900 text-lg">Create Sales Quotation</h2>
          <form onSubmit={handleCreate} className="space-y-4">
            {availableTemplates.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label mb-0">Quotation Design Template ({availableTemplates.length} available)</label>
                  <Link href="/documents/studio?type=QUOTATION" className="text-xs text-primary font-semibold hover:underline">
                    Customise or Generate with AI →
                  </Link>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
                  {availableTemplates.map((t: any) => {
                    const tid = t._id || t.code;
                    const pColor = t.designConfiguration?.colors?.primary || '#5145CD';
                    const sColor = t.designConfiguration?.colors?.accent || '#10B981';
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, selectedTemplateId: tid }))}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          form.selectedTemplateId === tid ? 'border-primary bg-indigo-50/70 ring-1 ring-primary' : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: pColor }} />
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: sColor }} />
                          {t.isDefault && <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold ml-auto">Default</span>}
                        </div>
                        <div className="font-semibold text-xs text-gray-900 truncate">{t.name}</div>
                        <div className="text-[10px] text-gray-500 truncate">{t.industry}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className="label">Title</label><input className="input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} /></div>
              <div>
                <label className="label">Store / Branch *</label>
                <select
                  className="input"
                  value={form.storeId}
                  onChange={(e) => setForm((f) => ({ ...f, storeId: e.target.value }))}
                >
                  <option value="">-- Primary Business Branch --</option>
                  {stores.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.name} {st.code ? `(${st.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Existing Customer (Optional)</label>
                <select
                  className="input"
                  value={form.customerId}
                  onChange={(e) => {
                    const c = customers.find((x) => x._id === e.target.value);
                    setForm((f) => ({
                      ...f,
                      customerId: e.target.value,
                      customerName: c ? c.name : f.customerName,
                      customerEmail: c?.email || f.customerEmail,
                      customerPhone: c?.phone || f.customerPhone,
                    }));
                  }}
                >
                  <option value="">-- Manual customer entry --</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.phone || c.email || 'Retail'})</option>
                  ))}
                </select>
              </div>
              <div><label className="label">Customer Name *</label><input className="input" required value={form.customerName} onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))} /></div>
              <div><label className="label">Customer Email</label><input className="input" type="email" value={form.customerEmail} onChange={(e) => setForm((f) => ({ ...f, customerEmail: e.target.value }))} /></div>
              <div><label className="label">Customer Phone</label><input className="input" value={form.customerPhone} onChange={(e) => setForm((f) => ({ ...f, customerPhone: e.target.value }))} /></div>
              <div><label className="label">Valid For (Days)</label><input className="input" type="number" min="1" value={form.expiryDays} onChange={(e) => setForm((f) => ({ ...f, expiryDays: e.target.value }))} /></div>
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="label m-0">Add Line Items</label>
                <select
                  className="input w-72"
                  value=""
                  onChange={(e) => e.target.value && addProductRow(e.target.value)}
                >
                  <option value="">+ Select Product to Add…</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} ({formatCurrency(p.unitPrice ?? p.price ?? 0, currency)})</option>
                  ))}
                </select>
              </div>
              {form.items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="grid grid-cols-12 gap-2 items-center mb-2">
                  <div className="col-span-5 text-sm font-medium">{item.name}</div>
                  <div className="col-span-2"><input className="input" type="number" min="1" value={item.quantity} onChange={(e) => {
                    const q = Number(e.target.value) || 1;
                    setForm((f) => ({ ...f, items: f.items.map((x, i) => (i === idx ? { ...x, quantity: q } : x)) }));
                  }} /></div>
                  <div className="col-span-3"><input className="input" type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => {
                    const up = Number(e.target.value) || 0;
                    setForm((f) => ({ ...f, items: f.items.map((x, i) => (i === idx ? { ...x, unitPrice: up } : x)) }));
                  }} /></div>
                  <div className="col-span-2 text-right">
                    <button type="button" onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))} className="text-red-500 text-xs">Remove</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className="label">Discount Type</label>
                <select className="input" value={form.discountType} onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}>
                  <option value="NONE">None</option>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Fixed Amount</option>
                </select>
              </div>
              <div><label className="label">Discount Value</label><input className="input" type="number" min="0" step="0.01" value={form.discountValue} onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))} /></div>
              <div><label className="label">Delivery Fee</label><input className="input" type="number" min="0" step="0.01" value={form.deliveryFee} onChange={(e) => setForm((f) => ({ ...f, deliveryFee: e.target.value }))} /></div>
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary text-sm">{saving ? 'Issuing…' : 'Issue Quotation'}</button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input className="input pl-9" placeholder="Search quote # or customer…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {['DRAFT', 'ISSUED', 'SENT', 'VIEWED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CONVERTED'].map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Quote #', 'Customer', 'Valid Until', 'Total', 'Status', 'Actions'].map((h) => (
                <th key={h} className="table-header">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading quotations…</td></tr>
            ) : quotations.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                <FileText size={36} className="mx-auto mb-2 opacity-30" />
                No quotations found
              </td></tr>
            ) : (
              quotations.map((q) => {
                const canConvert = ['ISSUED', 'SENT', 'VIEWED', 'ACCEPTED'].includes(q.status);
                return (
                  <tr key={q._id} className="hover:bg-gray-50">
                    <td className="table-cell">
                      <div className="font-mono text-xs font-bold text-primary">{q.quotationNumber}</div>
                      <div className="text-[11px] text-gray-500">v{q.revisionNumber || 1}</div>
                    </td>
                    <td className="table-cell font-medium text-gray-900">
                      <div>{q.customerSnapshot?.name}</div>
                      {(q.storeId?.name || q.storeSnapshot?.name) && (
                        <div className="text-[11px] font-medium text-indigo-600 mt-0.5">
                          Branch: {q.storeId?.name || q.storeSnapshot?.name}
                        </div>
                      )}
                    </td>
                    <td className="table-cell text-xs text-gray-600">{new Date(q.expiryDate).toLocaleDateString()}</td>
                    <td className="table-cell font-semibold">{formatCurrency(q.totalAmount, q.currency || currency)}</td>
                    <td className="table-cell">
                      <span className="badge bg-indigo-50 text-indigo-700">{q.status}</span>
                      {q.convertedTransactionNumber && (
                        q.convertedTransactionId ? (
                          <Link
                            href={`/transactions/${q.convertedTransactionId}`}
                            className="block text-[10px] text-emerald-700 hover:underline font-mono mt-0.5"
                          >
                            {q.convertedTransactionNumber} →
                          </Link>
                        ) : (
                          <div className="text-[10px] text-emerald-700 font-mono mt-0.5">{q.convertedTransactionNumber}</div>
                        )
                      )}
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <ActionButtonGroup className="justify-start">
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(q)}
                          disabled={busyId === q._id}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[10px] border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap disabled:opacity-50"
                        >
                          <FileDown size={16} /> PDF
                        </button>
                        <ActionButton
                          variant="neutral"
                          onClick={async () => {
                            try {
                              const r = await api.post(`/v1/quotations/${q._id}/share`);
                              const url = `${window.location.origin}/q/${r.data.data.shareToken}`;
                              await navigator.clipboard?.writeText(url).catch(() => {});
                              setSharedUrl(url);
                              setNotice(`Customer quotation link copied: ${url}`);
                              load();
                            } catch (err: any) {
                              setError(err.response?.data?.message || 'Failed to generate share link');
                            }
                          }}
                          title="Copy Customer Share Link"
                        >
                          <Share2 size={18} />
                        </ActionButton>
                        {['ISSUED', 'SENT', 'VIEWED'].includes(q.status) && (
                          <>
                            <ActionButton
                              variant="activate"
                              onClick={async () => {
                                await api.post(`/v1/quotations/${q._id}/status/ACCEPTED`);
                                load();
                              }}
                              title="Mark Accepted"
                            >
                              <Check size={18} />
                            </ActionButton>
                            <ActionButton
                              variant="delete"
                              onClick={async () => {
                                await api.post(`/v1/quotations/${q._id}/status/REJECTED`, { reason: 'Declined' });
                                load();
                              }}
                              title="Mark Rejected"
                            >
                              <XCircle size={18} />
                            </ActionButton>
                          </>
                        )}
                        {['REJECTED', 'EXPIRED', 'ISSUED', 'SENT'].includes(q.status) && (
                          <ActionButton
                            variant="edit"
                            onClick={async () => {
                              await api.post(`/v1/quotations/${q._id}/revise`, { reason: 'Created revision' });
                              load();
                            }}
                            title="Create Revision"
                          >
                            <RefreshCw size={18} />
                          </ActionButton>
                        )}
                        {canConvert && (
                          <button
                            type="button"
                            onClick={() => handleConvert(q)}
                            disabled={busyId === q._id}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap disabled:opacity-50"
                          >
                            <ArrowRightCircle size={16} /> Convert to Sale
                          </button>
                        )}
                      </ActionButtonGroup>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <Pagination
          page={page}
          totalPages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
