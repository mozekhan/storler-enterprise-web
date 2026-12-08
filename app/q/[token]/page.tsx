'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';
import {
  CheckCircle2,
  XCircle,
  Download,
  Printer,
  Building2,
  Store,
  MapPin,
  Phone,
  Mail,
  Globe,
  Calendar,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency } from '@/lib/format';

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  DRAFT: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'Draft' },
  ISSUED: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Issued' },
  SENT: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Sent' },
  VIEWED: { bg: 'bg-violet-100', text: 'text-violet-700', label: 'Viewed' },
  ACCEPTED: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Accepted' },
  REJECTED: { bg: 'bg-rose-100', text: 'text-rose-700', label: 'Declined' },
  EXPIRED: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Expired' },
  CANCELLED: { bg: 'bg-slate-200', text: 'text-slate-600', label: 'Cancelled' },
  CONVERTED: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'Converted to Sale' },
};

export default function PublicQuotationPage() {
  const params = useParams();
  const token = String(params?.token || '');

  const [quotation, setQuotation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showDeclineBox, setShowDeclineBox] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [actorName, setActorName] = useState('');
  const [actionBanner, setActionBanner] = useState('');

  const loadQuotation = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(`${API_BASE}/public/quotations/${token}?format=json`, {
        headers: { Accept: 'application/json' },
      });
      const data = res.data?.data;
      setQuotation(data);
      if (data?.customerSnapshot?.name) {
        setActorName(data.customerSnapshot.name);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'This quotation link is invalid or no longer available.',
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadQuotation();
  }, [loadQuotation]);

  async function handleRespond(decision: 'ACCEPTED' | 'REJECTED') {
    setSubmitting(true);
    setError('');
    setActionBanner('');
    try {
      const res = await axios.post(
        `${API_BASE}/public/quotations/${token}/respond`,
        {
          decision,
          actorName: actorName.trim() || quotation?.customerSnapshot?.name || 'Customer',
          reason: decision === 'REJECTED' ? declineReason.trim() : '',
        },
        { headers: { Accept: 'application/json' } },
      );
      const updated = res.data?.data;
      setQuotation((prev: any) => ({
        ...prev,
        status: updated?.status || decision,
      }));
      setShowDeclineBox(false);
      setActionBanner(
        decision === 'ACCEPTED'
          ? 'Thank you! This quotation has been accepted and the business has been notified.'
          : 'This quotation has been marked as declined.',
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to submit your response.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F5FA] flex flex-col items-center justify-center gap-3 p-6">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#5145CD] border-t-transparent" />
        <p className="text-sm font-medium text-slate-500">Loading quotation…</p>
      </div>
    );
  }

  if (error && !quotation) {
    return (
      <div className="min-h-screen bg-[#F4F5FA] flex items-center justify-center p-6">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <AlertCircle size={44} className="mx-auto text-rose-500" />
          <h1 className="text-lg font-bold text-slate-900">Quotation Unavailable</h1>
          <p className="text-sm text-slate-500">{error}</p>
        </div>
      </div>
    );
  }

  if (!quotation) return null;

  const biz = quotation.brandingSnapshot || quotation.businessProfileSnapshot || {};
  const store = quotation.storeSnapshot || (biz.branchName ? {
    name: biz.branchName,
    code: biz.branchCode,
    address: biz.branchAddress,
    phone: biz.branchPhone,
    email: biz.branchEmail,
  } : null);
  const cust = quotation.customerSnapshot || {};
  const currency = quotation.currency || biz.currency || 'NGN';
  const brandColor = biz.brandColor || '#5145CD';
  const statusInfo = STATUS_STYLES[quotation.status] || {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    label: quotation.status || 'Issued',
  };
  const canRespond = ['ISSUED', 'SENT', 'VIEWED'].includes(quotation.status);
  const pdfUrl = `/api/public/quotations/${encodeURIComponent(token)}/pdf`;

  return (
    <div className="min-h-screen bg-[#F4F5FA] py-6 px-4 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-700 shadow-xs">
              <FileText size={13} className="text-[#5145CD]" />
              {quotation.quotationNumber}
              {quotation.revisionNumber > 1 ? ` (Rev ${quotation.revisionNumber})` : ''}
            </span>
            <span className={`badge ${statusInfo.bg} ${statusInfo.text}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-info text-xs"
            >
              <Download size={14} />
              Download PDF
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary text-xs"
            >
              <Printer size={14} />
              Print
            </button>
          </div>
        </div>

        {/* Status / Feedback Banners */}
        {actionBanner && (
          <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-800 flex items-center gap-2.5">
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
            {actionBanner}
          </div>
        )}
        {error && (
          <div className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Main Quotation Document Sheet */}
        <div className="card overflow-hidden bg-white shadow-lg">
          {/* Branded Header */}
          <div
            className="p-6 sm:p-8 text-white"
            style={{ backgroundColor: brandColor }}
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                {biz.logoUrl ? (
                  <img
                    src={biz.logoUrl}
                    alt={biz.name || 'Business logo'}
                    className="h-14 w-14 rounded-xl bg-white object-contain p-1.5 shadow-sm shrink-0"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                    <Building2 size={24} />
                  </div>
                )}

                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    {biz.tradingName || biz.name || 'Business Quotation'}
                  </h1>
                  {biz.slogan && (
                    <p className="text-xs text-white/80 italic mt-0.5">{biz.slogan}</p>
                  )}
                  {store?.name && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white">
                      <Store size={12} />
                      Branch: {store.name}
                      {store.code ? ` (${store.code})` : ''}
                    </div>
                  )}

                  <div className="mt-2.5 space-y-1 text-xs text-white/85">
                    {(store?.address || biz.address) && (
                      <div className="flex items-center gap-1.5">
                        <MapPin size={12} className="shrink-0" />
                        <span>{store?.address || biz.address}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      {(store?.phone || biz.phone) && (
                        <span className="inline-flex items-center gap-1">
                          <Phone size={12} />
                          {store?.phone || biz.phone}
                        </span>
                      )}
                      {(store?.email || biz.email) && (
                        <span className="inline-flex items-center gap-1">
                          <Mail size={12} />
                          {store?.email || biz.email}
                        </span>
                      )}
                      {biz.website && (
                        <span className="inline-flex items-center gap-1">
                          <Globe size={12} />
                          {biz.website}
                        </span>
                      )}
                    </div>
                    {(biz.registrationNumber || biz.taxId) && (
                      <p className="text-[11px] text-white/75">
                        {[
                          biz.registrationNumber ? `RC: ${biz.registrationNumber}` : '',
                          biz.taxId ? `TIN: ${biz.taxId}` : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <p className="text-xs font-bold uppercase tracking-widest text-white/75">
                  Quotation
                </p>
                <p className="text-lg font-extrabold mt-0.5">
                  {quotation.quotationNumber}
                </p>
                <div className="mt-2 space-y-1 text-xs text-white/85">
                  <p className="inline-flex items-center gap-1.5 sm:justify-end">
                    <Calendar size={12} />
                    Issued: {new Date(quotation.issueDate).toLocaleDateString()}
                  </p>
                  <p className="block">
                    Valid Until: {new Date(quotation.expiryDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Prepared For + Summary Strip */}
          <div className="grid gap-4 sm:grid-cols-2 border-b border-slate-100 bg-slate-50/70 px-6 py-5 sm:px-8">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Prepared For
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {cust.name || 'Valued Customer'}
              </p>
              {cust.companyName && (
                <p className="text-xs font-semibold text-slate-600">{cust.companyName}</p>
              )}
              <div className="mt-1 space-y-0.5 text-xs text-slate-500">
                {cust.email && <p>{cust.email}</p>}
                {cust.phone && <p>{cust.phone}</p>}
                {cust.address && <p>{cust.address}</p>}
              </div>
            </div>

            <div className="sm:text-right flex flex-col justify-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Quotation Total
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
                {formatCurrency(quotation.totalAmount || 0, currency)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {quotation.title || 'Sales Quotation'} · {quotation.items?.length || 0} item(s)
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto px-6 py-5 sm:px-8">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="table-header rounded-l-lg">Item</th>
                  <th className="table-header text-right">Qty</th>
                  <th className="table-header text-right">Unit Price</th>
                  <th className="table-header text-right">Tax</th>
                  <th className="table-header text-right rounded-r-lg">Total</th>
                </tr>
              </thead>
              <tbody>
                {(quotation.items || []).map((item: any, idx: number) => (
                  <tr
                    key={`${item.productId || item.name}-${idx}`}
                    className="border-b border-slate-100 last:border-0"
                  >
                    <td className="table-cell">
                      <div className="font-semibold text-slate-900">{item.name}</div>
                      {(item.sku || item.description) && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          {[item.sku ? `SKU: ${item.sku}` : '', item.description]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="table-cell text-right font-medium">
                      {item.quantity} {item.unitOfMeasure || ''}
                    </td>
                    <td className="table-cell text-right">
                      {formatCurrency(item.unitPrice || 0, currency)}
                    </td>
                    <td className="table-cell text-right text-slate-500">
                      {item.taxRate ? `${item.taxRate}%` : '—'}
                    </td>
                    <td className="table-cell text-right font-bold text-slate-900">
                      {formatCurrency(
                        item.lineTotal ?? Number(item.quantity || 0) * Number(item.unitPrice || 0),
                        currency,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals Breakdown */}
            <div className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(quotation.subtotal || 0, currency)}
                  </span>
                </div>
                {Number(quotation.discountTotal || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="font-semibold">
                      -{formatCurrency(quotation.discountTotal, currency)}
                    </span>
                  </div>
                )}
                {Number(quotation.taxTotal || 0) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Tax / VAT</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(quotation.taxTotal, currency)}
                    </span>
                  </div>
                )}
                {Number(quotation.deliveryFee || 0) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery Fee</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(quotation.deliveryFee, currency)}
                    </span>
                  </div>
                )}
                {Number(quotation.additionalCharges || 0) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{quotation.additionalChargesLabel || 'Additional Charges'}</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(quotation.additionalCharges, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-extrabold text-slate-900">
                  <span>Grand Total</span>
                  <span style={{ color: brandColor }}>
                    {formatCurrency(quotation.totalAmount || 0, currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Notes, Terms & Payment Instructions */}
            {(quotation.notes || quotation.termsAndConditions || quotation.paymentInstructions) && (
              <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 text-xs">
                {quotation.notes && (
                  <div>
                    <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                      Notes
                    </p>
                    <p className="mt-1 text-slate-600 whitespace-pre-line leading-5">
                      {quotation.notes}
                    </p>
                  </div>
                )}
                {quotation.paymentInstructions && (
                  <div>
                    <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                      Payment Instructions
                    </p>
                    <p className="mt-1 text-slate-600 whitespace-pre-line leading-5">
                      {quotation.paymentInstructions}
                    </p>
                  </div>
                )}
                {quotation.termsAndConditions && (
                  <div className="sm:col-span-2">
                    <p className="font-bold uppercase tracking-wider text-slate-400 text-[10px]">
                      Terms &amp; Conditions
                    </p>
                    <p className="mt-1 text-slate-500 whitespace-pre-line leading-5">
                      {quotation.termsAndConditions}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Interactive Customer Approval Section */}
          {canRespond && (
            <div className="no-print border-t border-slate-200 bg-slate-50 px-6 py-5 sm:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Respond to this Quotation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Accept to confirm your order or decline with feedback.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleRespond('ACCEPTED')}
                    className="btn-success"
                  >
                    <CheckCircle2 size={15} />
                    {submitting ? 'Submitting…' : 'Accept Quotation'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setShowDeclineBox((v) => !v)}
                    className="btn-danger"
                  >
                    <XCircle size={15} />
                    Decline
                  </button>
                </div>
              </div>

              {showDeclineBox && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-white p-4 space-y-3">
                  <label className="label">Optional reason for declining</label>
                  <textarea
                    rows={2}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="e.g. Price adjustment needed or different delivery timeline..."
                    className="input"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDeclineBox(false)}
                      className="btn-secondary text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleRespond('REJECTED')}
                      className="btn-danger text-xs"
                    >
                      Confirm Decline
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="no-print text-center text-[11px] text-slate-400">
          Powered by Storler Enterprise Document Studio
        </p>
      </div>
    </div>
  );
}
