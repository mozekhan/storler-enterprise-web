'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeBusiness } = useBusiness();
  const [tx, setTx] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  useEffect(() => {
    setLoading(true);
    api.get(`/transactions/${id}`)
      .then((res) => setTx(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load transaction'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-gray-500 p-6">Loading transaction…</div>;
  if (error || !tx) {
    return (
      <div className="space-y-4">
        <Link href="/transactions" className="btn-ghost text-sm inline-flex"><ArrowLeft size={16} /> Back</Link>
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error || 'Transaction not found'}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/transactions" className="btn-ghost text-sm"><ArrowLeft size={16} /> Back</Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transaction {tx.transactionId || tx._id.slice(-8)}</h1>
          <p className="text-sm text-gray-500">{formatDate(tx.createdAt)} · Status: {tx.status}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Total Amount</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(tx.totalAmount, currency)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Payment Method</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{tx.paymentMethod || 'Pending'}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Status</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{tx.status}</p>
        </div>
      </div>

      {tx.items && tx.items.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 font-semibold text-gray-900">Line Items</div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-header">Product</th>
                <th className="table-header text-right">Qty</th>
                <th className="table-header text-right">Unit Price</th>
                <th className="table-header text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tx.items.map((item: any, idx: number) => (
                <tr key={item._id || idx}>
                  <td className="table-cell font-medium">{item.productName || item.name || 'Item'}</td>
                  <td className="table-cell text-right">{item.quantity}</td>
                  <td className="table-cell text-right">{formatCurrency(item.unitPrice || item.price, currency)}</td>
                  <td className="table-cell text-right font-semibold">
                    {formatCurrency((item.unitPrice || item.price || 0) * (item.quantity || 1), currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
