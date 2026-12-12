'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDateTime, safeSliceId } from '@/lib/format';
import Link from 'next/link';
import { ArrowLeft, Receipt, User, Store as StoreIcon } from 'lucide-react';

export default function TransactionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeBusiness } = useBusiness();
  const [tx, setTx] = useState<any>(null);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = tx?.currency || activeBusiness?.currency || 'NGN';

  useEffect(() => {
    if (!id) {
      setError('Invalid transaction ID');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    Promise.all([
      api.get(`/transactions/${id}`),
      api.get(`/receipts/transaction/${id}`).catch(() => ({ data: { data: [] } })),
    ])
      .then(([txRes, rcRes]) => {
        const resolved = txRes.data?.data?.transaction ?? txRes.data?.data ?? null;
        if (!resolved || typeof resolved !== 'object') {
          setTx(null);
          setError('Transaction data unavailable');
          return;
        }
        setTx(resolved);
        const rcList = Array.isArray(rcRes.data?.data) ? rcRes.data.data : [];
        setReceipts(rcList);
      })
      .catch((err) => {
        setTx(null);
        setError(err.response?.data?.message || 'Failed to load transaction');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-gray-500 p-6">Loading transaction…</div>;
  if (error || !tx) {
    return (
      <div className="space-y-4">
        <Link href="/transactions" className="btn-ghost text-sm inline-flex"><ArrowLeft size={16} /> Back</Link>
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error || 'Transaction not found'}
        </div>
      </div>
    );
  }

  const displayId = tx?.transactionNumber || tx?.transactionId || safeSliceId(tx?._id);
  const items = Array.isArray(tx?.items) ? tx.items : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/transactions" className="btn-ghost text-sm"><ArrowLeft size={16} /> Back</Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Transaction {displayId}</h1>
            <p className="text-sm text-gray-500">
              {formatDateTime(tx?.salesTimestamp || tx?.createdAt)} · Status: {tx?.status || 'UNKNOWN'}
            </p>
          </div>
        </div>
        {(tx?.finalReceiptId || receipts.length > 0) && (
          <Link
            href={`/receipts/${tx?.finalReceiptId || receipts[0]?._id}`}
            className="btn-secondary text-sm"
          >
            <Receipt size={15} /> View Receipt
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Total Amount</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(tx?.totalAmount, currency)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Amount Paid</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(tx?.amountPaid, currency)}</p>
          {Number(tx?.balanceDue || 0) > 0 && (
            <p className="text-xs text-amber-600 mt-0.5">Balance: {formatCurrency(tx.balanceDue, currency)}</p>
          )}
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Payment Status</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{tx?.paymentStatus || tx?.paymentMethod || 'Pending'}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-gray-500 uppercase">Store & Attendant</p>
          <div className="mt-1 space-y-1 text-sm text-gray-800">
            <div className="flex items-center gap-1.5 font-medium">
              <StoreIcon size={14} className="text-gray-400" />
              {tx?.storeId?.name || 'Store'}
            </div>
            {tx?.salesAttendantId && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <User size={13} className="text-gray-400" />
                {tx.salesAttendantId.firstName} {tx.salesAttendantId.lastName}
              </div>
            )}
          </div>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 font-semibold text-gray-900">Line Items ({items.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-header">Product</th>
                  <th className="table-header">SKU</th>
                  <th className="table-header text-right">Qty</th>
                  <th className="table-header text-right">Released</th>
                  <th className="table-header text-right">Remaining</th>
                  <th className="table-header text-right">Unit Price</th>
                  <th className="table-header text-right">Discount</th>
                  <th className="table-header text-right">Tax</th>
                  <th className="table-header text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item: any, idx: number) => {
                  const qty = Number(item?.quantity || 0);
                  const releasedQty = Number(item?.releasedQuantity || 0);
                  const remainingQty = Math.max(0, qty - releasedQty);
                  const unit = Number(item?.unitPrice ?? item?.price ?? 0);
                  const lineTotal = Number(item?.totalPrice ?? unit * qty);
                  return (
                    <tr key={item?._id || idx}>
                      <td className="table-cell font-medium">
                        <div>{item?.productName || item?.name || item?.productId?.name || 'Item'}</div>
                        {(item?.pricingSnapshot?.priceListName || item?.pricingSnapshot?.appliedTier || item?.pricingSnapshot?.isNegotiated || (item?.unitCode && item.unitCode !== 'BASE')) && (
                          <div className="mt-0.5 flex flex-wrap gap-1 text-[10px]">
                            {item?.unitCode && item.unitCode !== 'BASE' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                Unit: {item?.pricingSnapshot?.unitName || item.unitCode}
                              </span>
                            )}
                            {item?.pricingSnapshot?.priceListName && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                                {item.pricingSnapshot.priceListName}
                              </span>
                            )}
                            {item?.pricingSnapshot?.appliedTier && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                                Tier {item.pricingSnapshot.appliedTier.minQty}+
                              </span>
                            )}
                            {item?.pricingSnapshot?.isNegotiated && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-medium">
                                Negotiated{item.pricingSnapshot.overrideReason ? `: ${item.pricingSnapshot.overrideReason}` : ''}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="table-cell font-mono text-xs text-gray-500">{item?.sku || item?.productId?.sku || '—'}</td>
                      <td className="table-cell text-right">{qty}</td>
                      <td className="table-cell text-right font-medium text-emerald-700">{releasedQty}</td>
                      <td className="table-cell text-right">
                        {remainingQty > 0 ? (
                          <span className="badge bg-amber-50 text-amber-800">{remainingQty} left</span>
                        ) : (
                          <span className="badge bg-emerald-50 text-emerald-700">Done</span>
                        )}
                      </td>
                      <td className="table-cell text-right">{formatCurrency(unit, currency)}</td>
                      <td className="table-cell text-right text-gray-500">{formatCurrency(item?.discountAmount || 0, currency)}</td>
                      <td className="table-cell text-right text-gray-500">{formatCurrency(item?.taxAmount || 0, currency)}</td>
                      <td className="table-cell text-right font-semibold">{formatCurrency(lineTotal, currency)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap justify-end gap-6 text-sm">
            <div><span className="text-gray-500">Subtotal:</span> <span className="font-medium">{formatCurrency(tx?.subtotal, currency)}</span></div>
            <div><span className="text-gray-500">Discount:</span> <span className="font-medium">-{formatCurrency(tx?.discountTotal, currency)}</span></div>
            <div><span className="text-gray-500">Tax:</span> <span className="font-medium">{formatCurrency(tx?.taxTotal, currency)}</span></div>
            <div><span className="text-gray-700 font-bold">Total:</span> <span className="font-bold text-gray-900">{formatCurrency(tx?.totalAmount, currency)}</span></div>
          </div>
        </div>
      ) : (
        <div className="card p-6 text-sm text-gray-500">No line items recorded for this transaction.</div>
      )}
      {receipts.length > 0 && (
        <div className="card p-5 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-gray-900">
            <Receipt size={16} className="text-indigo-600" />
            Linked Receipts ({receipts.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {receipts.map((r: any) => (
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
                <span className="text-xs font-semibold text-indigo-600">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
