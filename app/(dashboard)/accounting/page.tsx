'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { BookOpen, FileSpreadsheet, Percent, ArrowLeftRight, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';

type Tab = 'accounts' | 'journals' | 'tax' | 'transfers';

export default function AccountingPage() {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';
  const [tab, setTab] = useState<Tab>('accounts');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [accounts, setAccounts] = useState<any[]>([]);
  const [journals, setJournals] = useState<any[]>([]);
  const [taxRules, setTaxRules] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [newTax, setNewTax] = useState({ name: '', rate: '7.5', jurisdiction: 'Nigeria', isDefault: false });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, jRes, tRes, trRes] = await Promise.all([
        api.get('/accounting/accounts').catch(() => ({ data: { data: [] } })),
        api.get('/accounting/journals').catch(() => ({ data: { data: { entries: [] } } })),
        api.get('/accounting/tax-rules').catch(() => ({ data: { data: [] } })),
        api.get('/accounting/transfers').catch(() => ({ data: { data: [] } })),
      ]);
      setAccounts(aRes.data.data?.accounts || aRes.data.data || []);
      setJournals(jRes.data.data?.entries || jRes.data.data?.journals || jRes.data.data || []);
      setTaxRules(tRes.data.data?.taxRules || tRes.data.data || []);
      setTransfers(trRes.data.data?.transfers || trRes.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load accounting ledger');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const handleCreateTaxRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/accounting/tax-rules', { ...newTax, rate: Number(newTax.rate) });
      setNotice(`Tax rule "${newTax.name}" created.`);
      setNewTax({ name: '', rate: '7.5', jurisdiction: 'Nigeria', isDefault: false });
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create tax rule');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Accounting, Tax Rules & Transfers</h1>
        <p className="text-sm text-gray-500 mt-1">Double-entry chart of accounts, journal entries, tax rules, and inter-store stock transfers</p>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</div>}
      {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2"><AlertTriangle size={16} /> {error}</div>}

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'accounts', label: `Chart of Accounts (${accounts.length})`, icon: BookOpen },
          { key: 'journals', label: `Journal Entries (${journals.length})`, icon: FileSpreadsheet },
          { key: 'tax', label: `Tax Rules (${taxRules.length})`, icon: Percent },
          { key: 'transfers', label: `Stock Transfers (${transfers.length})`, icon: ArrowLeftRight },
        ].map((t: any) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button key={t.key} type="button" onClick={() => setTab(t.key)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold ${active ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-700'}`}>
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-gray-400">Loading ledger…</div>
      ) : (
        <>
          {tab === 'accounts' && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Code</th>
                    <th className="table-header">Account Name</th>
                    <th className="table-header">Type</th>
                    <th className="table-header text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {accounts.map((a) => (
                    <tr key={a._id}>
                      <td className="table-cell font-mono text-xs">{a.code}</td>
                      <td className="table-cell font-medium text-gray-900">{a.name}</td>
                      <td className="table-cell"><span className="badge bg-indigo-50 text-indigo-700">{a.type}</span></td>
                      <td className="table-cell text-right font-semibold">{formatCurrency(a.balance || 0, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'journals' && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Date</th>
                    <th className="table-header">Reference</th>
                    <th className="table-header">Description</th>
                    <th className="table-header">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {journals.map((j) => (
                    <tr key={j._id}>
                      <td className="table-cell text-xs text-gray-500">{formatDate(j.date || j.createdAt)}</td>
                      <td className="table-cell font-mono text-xs">{j.entryNumber || j.reference || '—'}</td>
                      <td className="table-cell">{j.description || '—'}</td>
                      <td className="table-cell"><span className="badge bg-emerald-50 text-emerald-700">{j.status || 'POSTED'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'tax' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateTaxRule} className="card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div><label className="label">Tax Name *</label><input className="input" required placeholder="e.g. VAT 7.5%" value={newTax.name} onChange={(e) => setNewTax({ ...newTax, name: e.target.value })} /></div>
                <div><label className="label">Rate (%)</label><input type="number" step="0.01" className="input" required value={newTax.rate} onChange={(e) => setNewTax({ ...newTax, rate: e.target.value })} /></div>
                <div><label className="label">Jurisdiction</label><input className="input" value={newTax.jurisdiction} onChange={(e) => setNewTax({ ...newTax, jurisdiction: e.target.value })} /></div>
                <button type="submit" className="btn-primary text-sm"><Plus size={15} /> Add Tax Rule</button>
              </form>
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr><th className="table-header">Name</th><th className="table-header">Rate</th><th className="table-header">Jurisdiction</th><th className="table-header">Default</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {taxRules.map((tr) => (
                      <tr key={tr._id}>
                        <td className="table-cell font-semibold">{tr.name}</td>
                        <td className="table-cell">{tr.rate}%</td>
                        <td className="table-cell text-gray-500">{tr.jurisdiction || '—'}</td>
                        <td className="table-cell">{tr.isDefault ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'transfers' && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr><th className="table-header">Transfer #</th><th className="table-header">Date</th><th className="table-header">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transfers.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">No inter-store stock transfers yet.</td></tr>
                  ) : transfers.map((tr) => (
                    <tr key={tr._id}>
                      <td className="table-cell font-mono text-xs">{tr.transferNumber || tr._id.slice(-6)}</td>
                      <td className="table-cell text-xs text-gray-500">{formatDate(tr.createdAt)}</td>
                      <td className="table-cell"><span className="badge bg-indigo-50 text-indigo-700">{tr.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
