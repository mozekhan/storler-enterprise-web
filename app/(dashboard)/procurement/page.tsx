'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { Truck, ClipboardList, RotateCcw, Plus, CheckCircle2, AlertTriangle, PackageCheck, DollarSign } from 'lucide-react';

type Tab = 'suppliers' | 'purchases' | 'returns';

export default function ProcurementPage() {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';
  const [tab, setTab] = useState<Tab>('suppliers');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [returnsList, setReturnsList] = useState<any[]>([]);

  const [showSupForm, setShowSupForm] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', email: '', address: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, pRes, rRes] = await Promise.all([
        api.get('/suppliers').catch(() => ({ data: { data: { suppliers: [] } } })),
        api.get('/purchases').catch(() => ({ data: { data: { purchases: [] } } })),
        api.get('/returns').catch(() => ({ data: { data: { returns: [] } } })),
      ]);
      setSuppliers(sRes.data.data?.suppliers || sRes.data.data || []);
      setPurchases(pRes.data.data?.purchases || pRes.data.data || []);
      setReturnsList(rRes.data.data?.returns || rRes.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load procurement data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/suppliers', supForm);
      setNotice(`Supplier "${supForm.name}" added.`);
      setSupForm({ name: '', contactPerson: '', phone: '', email: '', address: '' });
      setShowSupForm(false);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create supplier');
    }
  };

  const handleReceivePO = async (id: string) => {
    if (!confirm('Mark this Purchase Order as received into inventory?')) return;
    try {
      await api.post(`/purchases/${id}/receive`, {});
      setNotice('Purchase order received and inventory updated.');
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Receive failed');
    }
  };

  const handlePayPO = async (po: any) => {
    const amt = prompt(`Enter payment amount (${currency}):`, String(po.balanceDue ?? po.totalAmount ?? 0));
    if (!amt) return;
    try {
      await api.post(`/purchases/${po._id}/pay`, { amount: Number(amt), method: 'TRANSFER' });
      setNotice('Supplier payment recorded.');
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Payment failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Procurement, Suppliers & Returns</h1>
        <p className="text-sm text-gray-500 mt-1">Manage suppliers, purchase orders, stock receiving, and customer returns</p>
      </div>

      {notice && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</div>}
      {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2"><AlertTriangle size={16} /> {error}</div>}

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'suppliers', label: `Suppliers (${suppliers.length})`, icon: Truck },
          { key: 'purchases', label: `Purchase Orders (${purchases.length})`, icon: ClipboardList },
          { key: 'returns', label: `Returns (${returnsList.length})`, icon: RotateCcw },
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
        <div className="card p-10 text-center text-gray-400">Loading…</div>
      ) : (
        <>
          {tab === 'suppliers' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setShowSupForm((v) => !v)} className="btn-primary text-sm"><Plus size={15} /> Add Supplier</button>
              </div>
              {showSupForm && (
                <form onSubmit={handleCreateSupplier} className="card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input className="input" required placeholder="Supplier Name *" value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} />
                  <input className="input" placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} />
                  <input className="input" placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} />
                  <input className="input" type="email" placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} />
                  <input className="input sm:col-span-2" placeholder="Address" value={supForm.address} onChange={(e) => setSupForm({ ...supForm, address: e.target.value })} />
                  <div className="sm:col-span-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setShowSupForm(false)} className="btn-ghost text-sm">Cancel</button>
                    <button type="submit" className="btn-primary text-sm">Save Supplier</button>
                  </div>
                </form>
              )}
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="table-header">Supplier</th>
                      <th className="table-header">Contact</th>
                      <th className="table-header">Phone / Email</th>
                      <th className="table-header">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {suppliers.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">No suppliers registered yet.</td></tr>
                    ) : suppliers.map((s) => (
                      <tr key={s._id}>
                        <td className="table-cell font-semibold text-gray-900">{s.name}</td>
                        <td className="table-cell text-gray-600">{s.contactPerson || '—'}</td>
                        <td className="table-cell text-xs text-gray-500">{s.phone || '—'} · {s.email || '—'}</td>
                        <td className="table-cell font-semibold">{formatCurrency(s.currentBalance || 0, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'purchases' && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">PO #</th>
                    <th className="table-header">Supplier</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Total</th>
                    <th className="table-header">Status</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purchases.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No purchase orders found.</td></tr>
                  ) : purchases.map((po) => (
                    <tr key={po._id}>
                      <td className="table-cell font-mono text-xs">{po.poNumber || po._id.slice(-6)}</td>
                      <td className="table-cell font-medium">{po.supplierId?.name || '—'}</td>
                      <td className="table-cell text-xs text-gray-500">{formatDate(po.createdAt)}</td>
                      <td className="table-cell font-semibold">{formatCurrency(po.totalAmount || 0, currency)}</td>
                      <td className="table-cell"><span className="badge bg-indigo-50 text-indigo-700">{po.status}</span></td>
                      <td className="table-cell text-right space-x-2 whitespace-nowrap">
                        {po.status !== 'RECEIVED' && (
                          <button onClick={() => handleReceivePO(po._id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
                            <PackageCheck size={14} /> Receive
                          </button>
                        )}
                        {(po.balanceDue ?? po.totalAmount) > 0 && (
                          <button onClick={() => handlePayPO(po)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                            <DollarSign size={14} /> Pay
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'returns' && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Return #</th>
                    <th className="table-header">Date</th>
                    <th className="table-header">Reason</th>
                    <th className="table-header">Refund Amount</th>
                    <th className="table-header">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {returnsList.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No returns recorded yet.</td></tr>
                  ) : returnsList.map((r) => (
                    <tr key={r._id}>
                      <td className="table-cell font-mono text-xs">{r.returnNumber || r._id.slice(-6)}</td>
                      <td className="table-cell text-xs text-gray-500">{formatDate(r.createdAt)}</td>
                      <td className="table-cell">{r.reason || '—'}</td>
                      <td className="table-cell font-semibold text-red-600">{formatCurrency(r.refundAmount || 0, currency)}</td>
                      <td className="table-cell"><span className="badge bg-amber-50 text-amber-800">{r.status || 'COMPLETED'}</span></td>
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
