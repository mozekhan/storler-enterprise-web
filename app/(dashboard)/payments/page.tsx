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
import { Eye } from 'lucide-react';

interface Payment {
  _id: string;
  paymentNumber?: string;
  amount: number;
  currency?: string;
  method?: string;
  paymentMethod?: string;
  status: string;
  reference?: string;
  createdAt: string;
  processedAt?: string;
  storeId?: { _id?: string; name?: string };
}

interface PaymentStats {
  totalRevenue?: number;
  totalPayments?: number;
  successfulPayments?: number;
  totalRefunded?: number;
  refundCount?: number;
  summary?: {
    totalRevenue?: number;
    totalTransactions?: number;
    totalRefunded?: number;
    refundCount?: number;
  };
  totals?: {
    totalAmount?: number;
    totalCount?: number;
  };
}

export default function PaymentsPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId, setActiveStore } = useStore();
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pr, sr] = await Promise.all([
        api.get('/payments', { params: { page, limit: 20, storeId: storeFilter } }),
        api.get('/payments/stats', { params: { storeId: storeFilter } }).catch(() => ({ data: { data: null } })),
      ]);
      setPayments(pr.data.data?.payments || pr.data.data || []);
      const pg = pr.data.data?.pagination || pr.data.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      setStats(sr.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="text-sm text-gray-500 mt-1">Payment records for completed transactions</p>
        </div>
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
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Revenue',
              value: formatCurrency(
                stats.totalRevenue ?? stats.summary?.totalRevenue ?? stats.totals?.totalAmount ?? 0,
                currency,
              ),
            },
            {
              label: 'Total Payments',
              value: String(
                stats.totalPayments ?? stats.totals?.totalCount ?? stats.summary?.totalTransactions ?? 0,
              ),
            },
            {
              label: 'Successful',
              value: String(
                stats.successfulPayments ?? stats.summary?.totalTransactions ?? stats.totals?.totalCount ?? 0,
              ),
            },
            {
              label: 'Refunded',
              value: `${formatCurrency(stats.totalRefunded ?? stats.summary?.totalRefunded ?? 0, currency)} (${stats.refundCount ?? stats.summary?.refundCount ?? 0})`,
            },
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
                {['Date', 'Branch', 'Amount', 'Method', 'Status', 'Reference', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No payments found</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="table-cell text-gray-600">{formatDate(p.processedAt || p.createdAt)}</td>
                    <td className="table-cell text-xs text-gray-600">{p.storeId?.name || '—'}</td>
                    <td className="table-cell font-semibold">{formatCurrency(p.amount, p.currency || currency)}</td>
                    <td className="table-cell text-gray-500">{p.method || p.paymentMethod || '—'}</td>
                    <td className="table-cell">
                      <span className={`badge ${p.status === 'SUCCESS' || p.status === 'COMPLETED' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500 font-mono text-xs">{p.reference || p.paymentNumber || '—'}</td>
                    <td className="table-cell text-right whitespace-nowrap">
                      <ActionButton
                        variant="view"
                        href={`/payments/${p._id}`}
                        title="View Payment & Receipts"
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
