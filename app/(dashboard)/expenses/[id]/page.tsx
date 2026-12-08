'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import {
  ArrowLeft,
  Store,
  User,
  Calendar,
  Tag,
  CreditCard,
  Paperclip,
  FileText,
  Trash2,
  ExternalLink,
} from 'lucide-react';

export default function ExpenseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';

  const [expense, setExpense] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/expenses/${id}`)
      .then((res) => setExpense(res.data?.data || null))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load expense details'))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleDelete() {
    if (!confirm('Delete this expense record?')) return;
    setDeleting(true);
    try {
      await api.delete(`/expenses/${id}`);
      router.push('/expenses');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete expense');
      setDeleting(false);
    }
  }

  if (loading) return <div className="card p-10 text-center text-gray-400">Loading expense…</div>;
  if (error || !expense) {
    return (
      <div className="space-y-4">
        <Link href="/expenses" className="btn-ghost text-sm inline-flex">
          <ArrowLeft size={16} /> Back to Expenses
        </Link>
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error || 'Expense not found'}
        </div>
      </div>
    );
  }

  const isDataImage = typeof expense.attachmentUrl === 'string' && expense.attachmentUrl.startsWith('data:image');
  const isImageUrl =
    typeof expense.attachmentUrl === 'string' &&
    /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(expense.attachmentUrl);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/expenses" className="btn-ghost p-2 rounded-xl border border-gray-200">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{expense.description}</h1>
            <p className="text-sm text-gray-500">
              Recorded {formatDateTime(expense.createdAt)} · Status: {expense.status}
            </p>
          </div>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold transition"
        >
          <Trash2 size={15} /> {deleting ? 'Deleting…' : 'Delete Expense'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase">Amount</div>
          <div className="text-2xl font-bold text-red-600 mt-1">
            {formatCurrency(expense.amount, expense.currency || currency)}
          </div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
            <Tag size={13} /> Category
          </div>
          <div className="text-lg font-bold text-gray-900 mt-1">{expense.category || 'Other'}</div>
        </div>
        <div className="card p-5">
          <div className="text-xs text-gray-500 uppercase flex items-center gap-1.5">
            <Calendar size={13} /> Expense Date
          </div>
          <div className="text-lg font-bold text-gray-900 mt-1">{formatDate(expense.date)}</div>
        </div>
      </div>

      <div className="card p-6 space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-2.5">
            <Store size={16} className="text-gray-400" />
            <div>
              <div className="text-xs text-gray-500">Store / Branch</div>
              <div className="font-semibold text-gray-900">
                {expense.storeId?.name || '—'} {expense.storeId?.code ? `(${expense.storeId.code})` : ''}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <CreditCard size={16} className="text-gray-400" />
            <div>
              <div className="text-xs text-gray-500">Payment Method</div>
              <div className="font-semibold text-gray-900">{expense.paymentMethod || 'CASH'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <User size={16} className="text-gray-400" />
            <div>
              <div className="text-xs text-gray-500">Recorded By</div>
              <div className="font-semibold text-gray-900">
                {expense.recordedBy
                  ? `${expense.recordedBy.firstName || ''} ${expense.recordedBy.lastName || ''}`.trim()
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {expense.notes && (
          <div className="pt-4 border-t border-gray-100">
            <div className="text-xs font-semibold text-gray-500 uppercase mb-1">Notes</div>
            <p className="text-gray-700 leading-relaxed">{expense.notes}</p>
          </div>
        )}
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-gray-900">
          <Paperclip size={16} className="text-indigo-600" />
          Supporting Evidence ({expense.evidenceType || 'NONE'})
        </div>

        {expense.reference && (
          <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center gap-2.5 text-sm">
            <FileText size={16} className="text-indigo-600" />
            <div>
              <div className="text-xs text-gray-500">Reference / Transaction / Invoice ID</div>
              <div className="font-mono font-semibold text-gray-900">{expense.reference}</div>
            </div>
          </div>
        )}

        {expense.attachmentUrl ? (
          isDataImage || isImageUrl ? (
            <div className="space-y-2">
              <img
                src={expense.attachmentUrl}
                alt="Expense receipt evidence"
                className="max-h-96 rounded-xl border border-gray-200 bg-white p-2 object-contain"
              />
              <a
                href={expense.attachmentUrl}
                download={`expense-${expense._id.slice(-6)}-receipt`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary inline-flex text-xs"
              >
                <ExternalLink size={13} /> Open / Download Receipt
              </a>
            </div>
          ) : (
            <a
              href={expense.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex text-xs"
            >
              <ExternalLink size={13} /> Open Attached Document
            </a>
          )
        ) : !expense.reference ? (
          <p className="text-sm text-gray-500">No supporting receipt or reference attached to this expense.</p>
        ) : null}
      </div>
    </div>
  );
}
