'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton } from '@/components/ui/ActionButton';
import { formatCurrency, formatDate } from '@/lib/format';
import Link from 'next/link';
import { FileText, Eye } from 'lucide-react';

interface Receipt {
  _id: string;
  receiptNumber: string;
  type?: string;
  totalAmount?: number;
  createdAt: string;
  storeId?: { _id?: string; name?: string } | string;
  transactionId?: { _id?: string; transactionNumber?: string; totalAmount?: number } | string;
  receiptData?: { totals?: { grandTotal?: number }; totalAmount?: number };
}

export default function ReceiptsPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId, setActiveStore } = useStore();
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/receipts', { params: { page, limit: 20, storeId: storeFilter } });
      setReceipts(res.data.data?.receipts || res.data.data || []);
      const pg = res.data.data?.pagination || res.data.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load receipts');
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
          <h1 className="text-2xl font-bold text-gray-900">Receipts</h1>
          <p className="text-sm text-gray-500 mt-1">Transaction receipts</p>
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

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Receipt #', 'Type', 'Branch', 'Date', 'Amount', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : receipts.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  <FileText size={40} className="mx-auto mb-2 opacity-30" />
                  No receipts found
                </td></tr>
              ) : (
                receipts.map((r) => {
                  const txObj = typeof r.transactionId === 'object' ? r.transactionId : null;
                  const storeObj = typeof r.storeId === 'object' ? r.storeId : null;
                  const resolvedAmount =
                    r.totalAmount ??
                    txObj?.totalAmount ??
                    r.receiptData?.totals?.grandTotal ??
                    r.receiptData?.totalAmount ??
                    0;
                  return (
                    <tr key={r._id} className="hover:bg-gray-50">
                      <td className="table-cell font-mono font-medium text-blue-600">
                        <Link href={`/receipts/${r._id}`} className="hover:underline">
                          {r.receiptNumber}
                        </Link>
                      </td>
                      <td className="table-cell">
                        <span className="badge bg-indigo-50 text-indigo-700">{r.type || 'RECEIPT'}</span>
                      </td>
                      <td className="table-cell text-xs text-gray-600">{storeObj?.name || '—'}</td>
                      <td className="table-cell text-gray-600">{formatDate(r.createdAt)}</td>
                      <td className="table-cell font-semibold">{formatCurrency(resolvedAmount, currency)}</td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <ActionButton
                          variant="view"
                          href={`/receipts/${r._id}`}
                          title="View Receipt"
                        >
                          <Eye size={18} />
                        </ActionButton>
                      </td>
                    </tr>
                  );
                })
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
