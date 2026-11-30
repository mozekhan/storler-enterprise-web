'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { Plus, TrendingDown } from 'lucide-react';

interface Expense {
  _id: string;
  description: string;
  amount: number;
  category?: string;
  date: string;
  createdAt: string;
}

export default function ExpensesPage() {
  const { activeBusiness } = useBusiness();
  const { activeStoreId } = useStore();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ description: '', amount: '', category: '', date: new Date().toISOString().split('T')[0] });
  const [saving, setSaving] = useState(false);

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (!activeStoreId) {
      setExpenses([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/expenses', { params: { limit: 50 } });
      setExpenses(res.data.data?.expenses || res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [activeStoreId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/expenses', {
        description: form.description,
        amount: Number(form.amount),
        category: form.category || undefined,
        date: form.date,
      });
      setForm({ description: '', amount: '', category: '', date: new Date().toISOString().split('T')[0] });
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-sm text-gray-500 mt-1">Track business expenses</p>
        </div>
        <button onClick={() => setCreating(!creating)} disabled={!activeStoreId} className="btn-primary text-sm">
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {!activeStoreId && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          Select a store to view and record expenses.
        </div>
      )}

      {creating && (
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Record Expense</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2"><label className="label">Description *</label><input className="input" required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
            <div><label className="label">Amount *</label><input className="input" type="number" required min="0" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></div>
            <div><label className="label">Category</label><input className="input" placeholder="e.g. Utilities" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} /></div>
            <div><label className="label">Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} /></div>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Record Expense'}</button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Date', 'Description', 'Category', 'Amount'].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : expenses.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  <TrendingDown size={40} className="mx-auto mb-2 opacity-30" />
                  No expenses recorded
                </td></tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e._id} className="hover:bg-gray-50">
                    <td className="table-cell text-gray-600">{formatDate(e.date || e.createdAt)}</td>
                    <td className="table-cell font-medium text-gray-900">{e.description}</td>
                    <td className="table-cell text-gray-500">{e.category || '—'}</td>
                    <td className="table-cell font-semibold text-red-600">{formatCurrency(e.amount, currency)}</td>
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
