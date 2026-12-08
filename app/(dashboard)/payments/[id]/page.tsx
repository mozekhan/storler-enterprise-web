'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { ArrowLeft, CreditCard, Receipt, ShoppingCart, Store, User } from 'lucide-react';

export default function PaymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';

  const [payment, setPayment] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/payments/${id}`)
      .then((res) => {
        setPayment(res.data?.data?.payment || null);
        setReceipts(res.data?.data?.receipts || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load payment details');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="card p-10 text-center text-gray-400">Loading payment…</div>;
  if (error || !payment) {
    return (
      <div className="space-y-4">
        <Link href="/payments" className="btn-ghost text-sm inline-flex">
          <ArrowLeft size={16} /> Back to Payments
        </Link>
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error || 'Payment not found'}
        </div>
      </div>
    );
  }

  const tx = typeof payment.transactionId === 'object' ? payment.transactionId : null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/payments" className="btn-ghost p-2 rounded-xl border border-gray-200">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Payment {payment.paymentNumber || payment.reference || payment._id.slice(-6)}
            </h1>
            <p className="text-sm text-gray-500">
              {formatDateTime(payment.processedAt || payment.createdAt)}
            </p>
          </div>
        </div>
        <span
          className={`badge ${
            payment.status === 'COMPLETED' || payment.status === 'SUCCESS'
              ? 'bg-emerald-50 text-emerald-700'
              : payment.status === 'REFUNDED'
              ? 'bg-red-50 text-red-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          {payment.status}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase">Amount</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {formatCurrency(payment.amount, payment.currency || currency)}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
            <CreditCard size={13} /> Payment Method
          </div>
          <div className="text-xl font-bold text-indigo-700 mt-1">
            {payment.method || payment.paymentMethod || '—'}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase">Reference</div>
          <div className="text-sm font-mono font-semibold text-gray-900 mt-2 break-all">
            {payment.reference || payment.paymentNumber || '—'}
          </div>
        </div>
      </div>

      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2.5">
          <Store size={16} className="text-gray-400" />
          <div>
            <div className="text-xs text-gray-500">Branch / Store</div>
            <div className="font-semibold text-gray-900">
              {payment.storeId?.name || '—'} {payment.storeId?.code ? `(${payment.storeId.code})` : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <User size={16} className="text-gray-400" />
          <div>
            <div className="text-xs text-gray-500">Processed By</div>
            <div className="font-semibold text-gray-900">
              {payment.processedBy
                ? `${payment.processedBy.firstName || ''} ${payment.processedBy.lastName || ''}`.trim()
                : '—'}
            </div>
          </div>
        </div>
      </div>

      {tx && (
        <div className="card p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="text-xs text-gray-500">Linked Transaction</div>
              <div className="font-mono font-bold text-gray-900">{tx.transactionNumber}</div>
              <div className="text-xs text-gray-500">
                Total: {formatCurrency(tx.totalAmount, currency)} · Status: {tx.status}
              </div>
            </div>
          </div>
          <Link href={`/transactions/${tx._id}`} className="btn-secondary text-xs">
            View Transaction →
          </Link>
        </div>
      )}

      <div className="card p-5 space-y-3">
        <div className="flex items-center gap-2 font-semibold text-gray-900">
          <Receipt size={16} className="text-indigo-600" />
          Linked Receipts ({receipts.length})
        </div>
        {receipts.length === 0 ? (
          <p className="text-sm text-gray-500">No receipts generated for this payment yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {receipts.map((r) => (
              <Link
                key={r._id}
                href={`/receipts/${r._id}`}
                className="flex items-center justify-between p-3.5 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition"
              >
                <div>
                  <div className="font-mono text-xs font-bold text-indigo-700">{r.receiptNumber}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {r.type || 'RECEIPT'} · {formatDateTime(r.createdAt)}
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-600">Open Receipt →</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
