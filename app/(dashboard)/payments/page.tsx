'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';

interface Payment {
  _id: string;
  amount: number;
  currency?: string;
  method?: string;
  paymentMethod?: string;
  status: string;
  reference?: string;
  createdAt: string;
}

interface PaymentStats {
  totalRevenue?: number;
  totalPayments?: number;
  successfulPayments?: number;
}

export default function PaymentsPage() {
  const { activeBusiness } = useBusiness();
  const { activeStoreId } = useStore();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (!activeStoreId) {
      setPayments([]);
      setStats(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [pr, sr] = await Promise.all([
        api.get('/payments', { params: { limit: 50 } }),
        api.get('/payments/stats').catch(() => ({ data: { data: null } })),
      ]);
      setPayments(pr.data.data?.payments || pr.data.data || []);
      setStats(sr.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [activeStoreId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="text-sm text-gray-500 mt-1">Payment records for completed transactions</p>
      </div>

      {!activeStoreId && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          Select a store to view its payment records.
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Revenue', value: formatCurrency(stats.totalRevenue || 0, currency) },
            { label: 'Total Payments', value: String(stats.totalPayments || 0) },
            { label: 'Successful', value: String(stats.successfulPayments || 0) },
          ].map((s) => (
            <div key={s.label} className="card p-5">
              <p className="text-xs font-medium text-gray-500 uppercase">{s.label}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Date', 'Amount', 'Method', 'Status', 'Reference'].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No payments found</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="table-cell text-gray-600">{formatDate(p.createdAt)}</td>
                    <td className="table-cell font-semibold">{formatCurrency(p.amount, p.currency || currency)}</td>
                    <td className="table-cell text-gray-500">{p.method || p.paymentMethod || '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${p.status === 'SUCCESS' || p.status === 'COMPLETED' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500 font-mono text-xs">{p.reference || '—'}</td>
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
