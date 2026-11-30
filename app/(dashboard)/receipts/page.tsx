'use client';
import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useStore } from '@/lib/StoreContext';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import Link from 'next/link';
import { FileText, Eye } from 'lucide-react';

interface Receipt {
  _id: string;
  receiptNumber: string;
  totalAmount: number;
  createdAt: string;
  transactionId?: string;
}

export default function ReceiptsPage() {
  const { activeBusiness } = useBusiness();
  const { activeStoreId } = useStore();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (!activeStoreId) {
      setReceipts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/receipts', { params: { limit: 50 } });
      setReceipts(res.data.data?.receipts || res.data.data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load receipts');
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
        <h1 className="text-2xl font-bold text-gray-900">Receipts</h1>
        <p className="text-sm text-gray-500 mt-1">Transaction receipts</p>
      </div>

      {!activeStoreId && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
          Select a store to view its receipts.
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Receipt #', 'Date', 'Amount', ''].map((h) => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : receipts.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                  <FileText size={40} className="mx-auto mb-2 opacity-30" />
                  No receipts found
                </td></tr>
              ) : (
                receipts.map((r) => (
                  <tr key={r._id} className="hover:bg-gray-50">
                    <td className="table-cell font-mono font-medium text-blue-600">{r.receiptNumber}</td>
                    <td className="table-cell text-gray-600">{formatDate(r.createdAt)}</td>
                    <td className="table-cell font-semibold">{formatCurrency(r.totalAmount, currency)}</td>
                    <td className="table-cell">
                      <Link href={`/receipts/${r._id}`} className="p-1.5 hover:bg-blue-50 text-blue-600 rounded inline-flex">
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
