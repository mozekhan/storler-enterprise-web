'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton } from '@/components/ui/ActionButton';
import { formatCurrency, formatDate } from '@/lib/format';
import { Plus, TrendingDown, Eye, Upload, Paperclip, FileText } from 'lucide-react';

const EXPENSE_CATEGORIES = [
  'Rent & Lease',
  'Utilities',
  'Salaries & Wages',
  'Inventory & Supplies',
  'Marketing & Advertising',
  'Transport & Fuel',
  'Maintenance & Repairs',
  'Taxes & Permits',
  'Software & Subscriptions',
  'Logistics & Delivery',
  'Other',
];

const EVIDENCE_TYPES = [
  { value: 'NONE', label: 'No Evidence / Petty Cash' },
  { value: 'RECEIPT_IMAGE', label: 'Receipt Image / Scan Upload' },
  { value: 'TRANSACTION_ID', label: 'Bank / POS Transaction ID' },
  { value: 'INVOICE_NUMBER', label: 'Vendor Invoice / Receipt Number' },
  { value: 'DOCUMENT_URL', label: 'External Document / Receipt URL' },
];

interface Expense {
  _id: string;
  description: string;
  amount: number;
  category?: string;
  customCategory?: string;
  paymentMethod?: string;
  evidenceType?: string;
  reference?: string;
  attachmentUrl?: string;
  storeId?: { _id?: string; name?: string; code?: string };
  date: string;
  createdAt: string;
}

export default function ExpensesPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId, setActiveStore } = useStore();
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    storeId: '',
    description: '',
    amount: '',
    category: 'Utilities',
    customCategory: '',
    paymentMethod: 'CASH',
    evidenceType: 'NONE',
    reference: '',
    attachmentUrl: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (activeStoreId && !form.storeId) {
      setForm((f) => ({ ...f, storeId: activeStoreId }));
    }
  }, [activeStoreId, form.storeId]);

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/expenses', {
        params: { page, limit: 20, storeId: storeFilter },
      });
      setExpenses(res.data.data?.expenses || res.data.data || []);
      const pg = res.data.data?.pagination || res.data.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [page, storeFilter]);

  useEffect(() => {
    setPage(1);
  }, [storeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function handleFileChange(file: File | null) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Receipt file must be under 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, attachmentUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const targetStore = form.storeId || activeStoreId;
    if (!targetStore) {
      setError('Please select a store/branch for this expense.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const resolvedCategory =
        form.category === 'Other' && form.customCategory.trim()
          ? form.customCategory.trim()
          : form.category;

      await api.post('/expenses', {
        storeId: targetStore,
        description: form.description.trim(),
        amount: Number(form.amount),
        category: resolvedCategory,
        customCategory: form.category === 'Other' ? form.customCategory.trim() : undefined,
        paymentMethod: form.paymentMethod,
        evidenceType: form.evidenceType,
        reference: form.reference.trim() || undefined,
        attachmentUrl: form.attachmentUrl.trim() || undefined,
        notes: form.notes.trim() || undefined,
        date: form.date,
      });

      setForm({
        storeId: activeStoreId || stores[0]?._id || '',
        description: '',
        amount: '',
        category: 'Utilities',
        customCategory: '',
        paymentMethod: 'CASH',
        evidenceType: 'NONE',
        reference: '',
        attachmentUrl: '',
        notes: '',
        date: new Date().toISOString().split('T')[0],
      });
      setCreating(false);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to record expense');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-sm text-gray-500 mt-1">Track branch expenses, categories, and supporting evidence</p>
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
          <button onClick={() => setCreating(!creating)} className="btn-primary text-sm">
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </div>

      {creating && (
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Record Expense</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Store / Branch *</label>
              <select
                className="input"
                required
                value={form.storeId}
                onChange={(e) => setForm((f) => ({ ...f, storeId: e.target.value }))}
              >
                <option value="">-- Select Store --</option>
                {stores.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} {s.code ? `(${s.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date *</label>
              <input
                className="input"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Description *</label>
              <input
                className="input"
                required
                placeholder="e.g. Monthly electricity bill for Lekki branch"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div>
              <label className="label">Category *</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {form.category === 'Other' ? (
              <div>
                <label className="label">Specify Category *</label>
                <input
                  className="input"
                  required
                  placeholder="Enter custom category"
                  value={form.customCategory}
                  onChange={(e) => setForm((f) => ({ ...f, customCategory: e.target.value }))}
                />
              </div>
            ) : (
              <div>
                <label className="label">Amount *</label>
                <input
                  className="input"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
            )}

            {form.category === 'Other' && (
              <div>
                <label className="label">Amount *</label>
                <input
                  className="input"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
            )}

            <div>
              <label className="label">Payment Method</label>
              <select
                className="input"
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
              >
                <option value="CASH">Cash</option>
                <option value="TRANSFER">Bank Transfer</option>
                <option value="CARD">Card / POS</option>
                <option value="MOBILE_MONEY">Mobile Money</option>
                <option value="CREDIT">Credit</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div>
              <label className="label">Evidence Type</label>
              <select
                className="input"
                value={form.evidenceType}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    evidenceType: e.target.value,
                    reference: '',
                    attachmentUrl: '',
                  }))
                }
              >
                {EVIDENCE_TYPES.map((et) => (
                  <option key={et.value} value={et.value}>{et.label}</option>
                ))}
              </select>
            </div>

            {form.evidenceType === 'RECEIPT_IMAGE' && (
              <div className="md:col-span-2 p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                <label className="label mb-0 flex items-center gap-1.5 text-indigo-900">
                  <Upload size={14} /> Upload Receipt Image / Scan
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
                />
                {form.attachmentUrl && form.attachmentUrl.startsWith('data:image') && (
                  <img src={form.attachmentUrl} alt="Receipt preview" className="max-h-40 rounded-lg border border-gray-200 bg-white p-1" />
                )}
                {form.attachmentUrl && !form.attachmentUrl.startsWith('data:image') && (
                  <div className="text-xs text-emerald-700 font-medium">Receipt file attached ✓</div>
                )}
                <div>
                  <label className="label text-xs">Optional Receipt / Ref Number</label>
                  <input
                    className="input"
                    placeholder="e.g. RCPT-9942"
                    value={form.reference}
                    onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                  />
                </div>
              </div>
            )}

            {form.evidenceType === 'TRANSACTION_ID' && (
              <div className="md:col-span-2">
                <label className="label">Bank / POS Transaction ID *</label>
                <input
                  className="input font-mono"
                  required
                  placeholder="e.g. NIP-000192837465"
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                />
              </div>
            )}

            {form.evidenceType === 'INVOICE_NUMBER' && (
              <div className="md:col-span-2">
                <label className="label">Vendor Invoice / Receipt Number *</label>
                <input
                  className="input font-mono"
                  required
                  placeholder="e.g. INV-2026-0412"
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                />
              </div>
            )}

            {form.evidenceType === 'DOCUMENT_URL' && (
              <div className="md:col-span-2">
                <label className="label">Receipt / Document URL *</label>
                <input
                  className="input"
                  type="url"
                  required
                  placeholder="https://..."
                  value={form.attachmentUrl}
                  onChange={(e) => setForm((f) => ({ ...f, attachmentUrl: e.target.value }))}
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="label">Notes (Optional)</label>
              <textarea
                className="input min-h-[70px]"
                placeholder="Additional details or approval remarks…"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>

            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Record Expense'}
              </button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Date', 'Store / Branch', 'Description', 'Category', 'Evidence', 'Amount', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                    <TrendingDown size={40} className="mx-auto mb-2 opacity-30" />
                    No expenses recorded
                  </td>
                </tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e._id} className="hover:bg-gray-50">
                    <td className="table-cell text-gray-600 whitespace-nowrap">{formatDate(e.date || e.createdAt)}</td>
                    <td className="table-cell text-xs font-medium text-indigo-700">
                      {e.storeId?.name || '—'}
                    </td>
                    <td className="table-cell font-medium text-gray-900">
                      <Link href={`/expenses/${e._id}`} className="hover:text-indigo-600 transition">
                        {e.description}
                      </Link>
                    </td>
                    <td className="table-cell">
                      <span className="badge bg-gray-100 text-gray-700">{e.category || 'Other'}</span>
                    </td>
                    <td className="table-cell text-xs text-gray-500">
                      {e.attachmentUrl ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <Paperclip size={12} /> File Attached
                        </span>
                      ) : e.reference ? (
                        <span className="inline-flex items-center gap-1 font-mono text-gray-700">
                          <FileText size={12} /> {e.reference}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="table-cell font-semibold text-red-600">
                      {formatCurrency(e.amount, currency)}
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      <ActionButton
                        variant="view"
                        href={`/expenses/${e._id}`}
                        title="View Expense Details"
                      >
                        <Eye size={18} />
                      </ActionButton>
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
    </div>
  );
}
