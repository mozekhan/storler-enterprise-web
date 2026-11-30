'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import Link from 'next/link';
import { ShoppingCart, Eye } from 'lucide-react';

interface Transaction {
  _id: string;
  transactionId?: string;
  status: string;
  totalAmount: number;
  items?: any[];
  itemCount?: number;
  paymentMethod?: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: 'bg-green-50 text-green-700',
  RELEASED: 'bg-green-50 text-green-700',
  PAID: 'bg-blue-50 text-blue-700',
  PENDING: 'bg-yellow-50 text-yellow-700',
  CANCELLED: 'bg-red-50 text-red-700',
  IN_PROGRESS: 'bg-blue-50 text-blue-700',
};

export default function TransactionsPage() {
  const { activeBusiness } = useBusiness();
  const { activeStoreId } = useStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (!activeStoreId) {
      setTransactions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params: any = { limit: 50 };
      if (status) params.status = status;
      const res = await api.get('/transactions', { params });
      setTransactions(res.data.data?.transactions || res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [activeStoreId, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <p className="text-sm text-gray-500 mt-1">Sales and transaction history</p>
      </div>

      {!activeStoreId && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          Select a store to view its transactions.
        </div>
      )}

      <div className="flex gap-3">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input text-sm w-auto">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAID">Paid</option>
          <option value="RELEASED">Released</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Transaction ID', 'Date', 'Items', 'Amount', 'Payment', 'Status', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  <ShoppingCart size={40} className="mx-auto mb-2 opacity-30" />
                  No transactions found
                </td></tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t._id} className="hover:bg-gray-50">
                    <td className="table-cell font-mono text-xs text-gray-600">{t.transactionId || t._id.slice(-8)}</td>
                    <td className="table-cell text-gray-600 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                    <td className="table-cell text-gray-600">{t.itemCount ?? t.items?.length ?? '—'}</td>
                    <td className="table-cell font-semibold">{formatCurrency(t.totalAmount, currency)}</td>
                    <td className="table-cell text-gray-500">{t.paymentMethod || '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${STATUS_COLORS[t.status] || 'bg-gray-50 text-gray-600'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="table-cell">
                      <Link href={`/transactions/${t._id}`} className="p-1.5 hover:bg-blue-50 text-blue-600 rounded inline-flex">
                        <Eye size={14} />
                      </Link>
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
