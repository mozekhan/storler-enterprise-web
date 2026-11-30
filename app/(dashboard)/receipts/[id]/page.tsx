'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';

export default function ReceiptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeBusiness } = useBusiness();
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  useEffect(() => {
    setLoading(true);
    api.get(`/receipts/${id}`)
      .then((res) => setReceipt(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load receipt'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="text-gray-500 p-6">Loading receipt…</div>;
  if (error || !receipt) {
    return (
      <div className="space-y-4">
        <Link href="/receipts" className="btn-ghost text-sm inline-flex"><ArrowLeft size={16} /> Back</Link>
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error || 'Receipt not found'}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <Link href="/receipts" className="btn-ghost text-sm"><ArrowLeft size={16} /> Back</Link>
        <button onClick={() => window.print()} className="btn-secondary text-sm"><Printer size={16} /> Print</button>
      </div>

      <div className="card p-8 space-y-6">
        <div className="border-b border-gray-200 pb-4 flex justify-between items-start">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{activeBusiness?.name || 'Storler Receipt'}</h1>
            <p className="text-sm text-gray-500 mt-1">Receipt #{receipt.receiptNumber}</p>
          </div>
          <div className="text-right text-sm text-gray-500">{formatDate(receipt.createdAt)}</div>
        </div>

        {receipt.items && receipt.items.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2 text-left text-xs font-semibold text-gray-500 uppercase">Item</th>
                <th className="py-2 text-right text-xs font-semibold text-gray-500 uppercase">Qty</th>
                <th className="py-2 text-right text-xs font-semibold text-gray-500 uppercase">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {receipt.items.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-2">{item.productName || item.name}</td>
                  <td className="py-2 text-right">{item.quantity}</td>
                  <td className="py-2 text-right font-medium">{formatCurrency(item.subtotal || (item.unitPrice || 0) * (item.quantity || 1), currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="border-t border-gray-200 pt-4 flex justify-between text-lg font-bold text-gray-900">
          <span>Total</span>
          <span>{formatCurrency(receipt.totalAmount, currency)}</span>
        </div>
      </div>
    </div>
  );
}
