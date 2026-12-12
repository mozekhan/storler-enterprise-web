'use client';
import { useEffect, useState, use } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDateTime, formatAddress, safeSliceId } from '@/lib/format';
import Link from 'next/link';
import { ArrowLeft, Printer, Download, ShieldCheck, PackageCheck } from 'lucide-react';

type PrintSize = '80mm' | '58mm' | 'a4';

export default function ReceiptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeBusiness } = useBusiness();
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [printSize, setPrintSize] = useState<PrintSize>('80mm');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!id) {
      setError('Invalid receipt ID');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api.get(`/receipts/${id}`)
      .then((res) => {
        const d = res.data?.data?.receipt ?? res.data?.data ?? null;
        if (!d || typeof d !== 'object') {
          setReceipt(null);
          setError('Receipt not found');
          return;
        }
        setReceipt(d);
      })
      .catch((err) => {
        setReceipt(null);
        setError(err.response?.data?.message || 'Failed to load receipt');
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handlePrint() {
    try {
      await api.post(`/receipts/${id}/print`).catch(() => {});
    } finally {
      window.print();
    }
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      const res = await api.get(`/receipts/${id}/download`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${receipt?.receiptNumber || `receipt-${safeSliceId(id)}`}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) return <div className="text-gray-500 p-6">Loading receipt…</div>;
  if (error || !receipt) {
    return (
      <div className="space-y-4">
        <Link href="/receipts" className="btn-ghost text-sm inline-flex"><ArrowLeft size={16} /> Back</Link>
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error || 'Receipt not found'}</div>
      </div>
    );
  }

  const rd = receipt.receiptData || {};
  const tx = typeof receipt.transactionId === 'object' ? receipt.transactionId : {};
  const biz = typeof receipt.businessId === 'object' ? receipt.businessId : (activeBusiness || {});
  const store = typeof receipt.storeId === 'object' ? receipt.storeId : rd.store || {};
  const currency = rd?.totals?.currency || tx?.currency || biz?.currency || activeBusiness?.currency || 'NGN';

  const rawItems: any[] =
    (Array.isArray(rd?.items) && rd.items.length > 0 ? rd.items : null) ||
    (Array.isArray(tx?.items) && tx.items.length > 0 ? tx.items : null) ||
    (Array.isArray(receipt.items) ? receipt.items : []);

  // Merge live transaction release progress into receipt items so quantities are always consistent
  const liveTxItemMap = new Map<string, any>();
  if (Array.isArray(tx?.items)) {
    for (const li of tx.items) {
      const pid = String(li?.productId?._id || li?.productId || li?._id || '');
      if (pid) liveTxItemMap.set(pid, li);
    }
  }
  const items: any[] = rawItems.map((it: any) => {
    const pid = String(it?.productId?._id || it?.productId || it?.id || it?._id || '');
    const live = pid ? liveTxItemMap.get(pid) : null;
    const ordered = Math.max(0, Number(it?.quantity ?? it?.purchasedQuantity ?? live?.quantity ?? 0));
    const released = Math.min(
      ordered,
      Math.max(0, Number(it?.releasedQuantity ?? 0), Number(live?.releasedQuantity ?? 0)),
    );
    const remaining = Math.max(0, ordered - released);
    return {
      ...it,
      quantity: ordered,
      releasedQuantity: released,
      remainingQuantity: remaining,
    };
  });

  const releasedItems: any[] =
    (Array.isArray(rd?.releasedItems) && rd.releasedItems.length > 0 ? rd.releasedItems : null) ||
    (Array.isArray(tx?.itemsReleased) ? tx.itemsReleased : []);

  const subtotal = rd?.totals?.subtotal ?? tx?.subtotal ?? receipt.subtotal ?? 0;
  const discountTotal = rd?.totals?.discountTotal ?? tx?.discountTotal ?? receipt.discountTotal ?? 0;
  const taxTotal = rd?.totals?.taxTotal ?? tx?.taxTotal ?? receipt.taxTotal ?? 0;
  const totalAmount = rd?.totals?.totalAmount ?? tx?.totalAmount ?? receipt.totalAmount ?? 0;
  const amountPaid = rd?.totals?.amountPaid ?? tx?.amountPaid ?? receipt.amountPaid ?? totalAmount;
  const balanceDue = rd?.totals?.balanceDue ?? tx?.balanceDue ?? Math.max(0, Number(totalAmount) - Number(amountPaid));

  const bizAddress = formatAddress(biz?.address);
  const storeAddress = formatAddress(store?.address);
  const cashier = tx?.salesAttendantId || tx?.financeAttendantId || receipt.printedBy;
  const cashierName = cashier?.firstName ? `${cashier.firstName} ${cashier.lastName || ''}`.trim() : null;
  const customerName = tx?.customerName || rd?.customer?.name || null;
  const customerPhone = tx?.customerPhone || rd?.customer?.phone || null;
  const paymentMethod = tx?.paymentMethod || rd?.payment?.method || tx?.payments?.[0]?.method || null;
  const paymentRef = rd?.payment?.reference || tx?.paymentReference || tx?.payments?.[0]?.reference || null;
  const footerMessage = store?.receiptFooter || biz?.settings?.receiptFooter || 'Thank you for your business!';

  return (
    <div className="space-y-6">
      {/* Toolbar (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/receipts" className="btn-ghost text-sm"><ArrowLeft size={16} /> Back</Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Receipt {receipt.receiptNumber || safeSliceId(receipt._id)}</h1>
            <p className="text-xs text-gray-500">Type: {receipt.type || 'SALES'} · Prints: {receipt.printCount || 0}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 text-xs">
            {(['58mm', '80mm', 'a4'] as PrintSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setPrintSize(sz)}
                className={`px-2.5 py-1 rounded font-semibold uppercase ${
                  printSize === sz ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
          <button onClick={handleDownloadPdf} disabled={downloading} className="btn-secondary text-sm">
            <Download size={15} /> {downloading ? 'Downloading…' : 'PDF'}
          </button>
          <button onClick={handlePrint} className="btn-primary text-sm">
            <Printer size={15} /> Print ({printSize.toUpperCase()})
          </button>
        </div>
      </div>

      {/* Receipt Preview & Printable Thermal/A4 Sheet */}
      <div className="flex justify-center">
        <div
          data-print-size={printSize}
          className={`receipt-print-sheet card bg-white text-gray-900 p-6 space-y-4 ${
            printSize === '58mm'
              ? 'w-full max-w-[260px] text-xs font-mono'
              : printSize === '80mm'
              ? 'w-full max-w-[360px] text-xs font-mono'
              : 'w-full max-w-2xl text-sm'
          }`}
        >
          {/* Business & Store Header */}
          <div className="text-center border-b border-dashed border-gray-300 pb-3 space-y-1">
            {biz?.logoUrl && (
              <img src={biz.logoUrl} alt={biz.name || 'Business Logo'} className="h-10 mx-auto object-contain mb-1" />
            )}
            <h2 className="font-bold uppercase tracking-wide text-sm">{biz?.name || activeBusiness?.name || 'Storler Business'}</h2>
            {bizAddress !== 'Address not provided' && <p className="text-[11px] text-gray-600">{bizAddress}</p>}
            {(biz?.phone || biz?.email || biz?.website) && (
              <p className="text-[11px] text-gray-600">
                {[biz.phone, biz.email, biz.website].filter(Boolean).join(' · ')}
              </p>
            )}
            {biz?.registrationNumber && (
              <p className="text-[10px] text-gray-500">Reg / TIN: {biz.registrationNumber}</p>
            )}

            {store?.name && (
              <div className="pt-1 text-[11px] text-gray-700">
                <span className="font-semibold">Branch: {store.name}</span>
                {store.code ? ` (${store.code})` : ''}
                {storeAddress !== 'Address not provided' ? ` — ${storeAddress}` : ''}
                {store.phone ? ` · ${store.phone}` : ''}
              </div>
            )}
          </div>

          {/* Receipt / Transaction Meta */}
          <div className="border-b border-dashed border-gray-300 pb-3 space-y-1 text-[11px]">
            <MetaRow label="Receipt #" value={receipt.receiptNumber || safeSliceId(receipt._id)} bold />
            <MetaRow label="Receipt Type" value={receipt.type || 'SALES'} />
            {tx?.transactionNumber && <MetaRow label="Transaction #" value={tx.transactionNumber} />}
            <MetaRow label="Date & Time" value={formatDateTime(receipt.createdAt)} />
            {tx?.status && <MetaRow label="Tx Status" value={tx.status} />}
            {tx?.paymentStatus && <MetaRow label="Payment Status" value={tx.paymentStatus} />}
            {paymentMethod && <MetaRow label="Method" value={paymentMethod} />}
            {paymentRef && <MetaRow label="Payment Ref" value={paymentRef} />}
            {cashierName && <MetaRow label="Staff / Cashier" value={cashierName} />}
            {customerName && <MetaRow label="Customer" value={`${customerName}${customerPhone ? ` (${customerPhone})` : ''}`} />}
          </div>

          {/* Line Items */}
          {items.length > 0 && (
            <div className="border-b border-dashed border-gray-300 pb-3">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="border-b border-gray-300 text-left">
                    <th className="py-1 font-semibold">Item</th>
                    <th className="py-1 text-right font-semibold">Qty</th>
                    <th className="py-1 text-right font-semibold">Price</th>
                    <th className="py-1 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((item: any, idx: number) => {
                    const qty = Number(item?.quantity || 1);
                    const unit = Number(item?.unitPrice ?? item?.price ?? 0);
                    const disc = Number(item?.discountAmount || 0);
                    const tax = Number(item?.taxAmount || 0);
                    const lineTotal = Number(item?.totalPrice ?? item?.subtotal ?? unit * qty);
                    return (
                      <tr key={item?._id || idx} className="align-top">
                        <td className="py-1.5 pr-1">
                          <div className="font-medium break-words">{item?.productName || item?.name || 'Item'}</div>
                          {item?.sku && <div className="text-[10px] text-gray-500">SKU: {item.sku}</div>}
                          {(item?.unitCode && item.unitCode !== 'BASE') || item?.pricingSnapshot?.priceListName || item?.pricingSnapshot?.appliedTier ? (
                            <div className="text-[10px] text-indigo-700">
                              {[
                                item?.unitCode && item.unitCode !== 'BASE' ? `Unit: ${item?.pricingSnapshot?.unitName || item.unitCode}` : '',
                                item?.pricingSnapshot?.priceListName ? `List: ${item.pricingSnapshot.priceListName}` : '',
                                item?.pricingSnapshot?.appliedTier ? `Tier ${item.pricingSnapshot.appliedTier.minQty}+` : '',
                              ].filter(Boolean).join(' · ')}
                            </div>
                          ) : null}
                          {(disc > 0 || tax > 0) && (
                            <div className="text-[10px] text-gray-500">
                              {disc > 0 ? `Disc -${formatCurrency(disc, currency)}` : ''}
                              {disc > 0 && tax > 0 ? ' · ' : ''}
                              {tax > 0 ? `Tax +${formatCurrency(tax, currency)}` : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-1.5 text-right whitespace-nowrap">{qty}</td>
                        <td className="py-1.5 text-right whitespace-nowrap">{formatCurrency(unit, currency)}</td>
                        <td className="py-1.5 text-right font-semibold whitespace-nowrap">{formatCurrency(lineTotal, currency)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Warehouse Release & Unreleased / Remaining Items Summary */}
          {(releasedItems.length > 0 || rd?.releaseSummary?.isPartialRelease || tx?.status === 'PARTIALLY_RELEASED') && (() => {
            const unreleasedRows = items
              .map((it: any) => {
                const ordered = Number(it?.quantity || 0);
                const relQty = Number(it?.releasedQuantity || 0);
                const remQty = Number(
                  it?.remainingQuantity !== undefined ? it.remainingQuantity : Math.max(0, ordered - relQty),
                );
                return {
                  name: it?.name || it?.productName || 'Item',
                  ordered,
                  relQty,
                  remQty,
                  unitPrice: Number(it?.unitPrice ?? it?.price ?? 0),
                };
              })
              .filter((r) => r.remQty > 0);
            const totalRemainingQty =
              rd?.releaseSummary?.remainingTotalQty ??
              unreleasedRows.reduce((sum, r) => sum + r.remQty, 0);
            const isPartial = Boolean(
              rd?.releaseSummary?.isPartialRelease ||
                tx?.status === 'PARTIALLY_RELEASED' ||
                (unreleasedRows.length > 0 && items.some((it: any) => Number(it?.releasedQuantity || 0) > 0)),
            );

            return (
              <div className="border-b border-dashed border-gray-300 pb-3 text-[11px] space-y-2">
                <div className="font-semibold flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1">
                    <PackageCheck size={13} /> Warehouse Release
                  </span>
                  {isPartial && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                      PARTIAL · {totalRemainingQty} LEFT
                    </span>
                  )}
                </div>
                {items.some((it: any) => Number(it?.releasedQuantity || 0) > 0) ? (
                  items.map((it: any, idx: number) => {
                    const ordered = Number(it?.quantity || 0);
                    const relQty = Number(it?.releasedQuantity || 0);
                    const remQty = Math.max(0, ordered - relQty);
                    return (
                      <div key={idx} className="flex justify-between text-gray-700">
                        <span className="truncate pr-2">{it?.name || it?.productName || 'Item'}</span>
                        <span className="whitespace-nowrap">
                          Rel {relQty}/{ordered}
                          {remQty > 0 ? ` · Rem ${remQty}` : ' · Done'}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  releasedItems.map((rel: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-gray-700">
                      <span>{rel.productName || rel.sku || 'Item'}</span>
                      <span>
                        Released: {rel.quantityReleased ?? rel.quantity ?? rel.releasedQuantity ?? 0}
                        {rel.remainingQuantity > 0 ? ` · Rem: ${rel.remainingQuantity}` : ''}
                      </span>
                    </div>
                  ))
                )}

                {unreleasedRows.length > 0 && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wide text-amber-900 text-center">
                      Unreleased / Remaining Items ({totalRemainingQty})
                    </div>
                    {unreleasedRows.map((u, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] text-amber-950">
                        <span className="truncate pr-2">
                          {u.name} ({u.relQty}/{u.ordered} rel)
                        </span>
                        <span className="font-bold whitespace-nowrap">{u.remQty} left</span>
                      </div>
                    ))}
                    <div className="text-[10px] text-amber-800 text-center pt-0.5">
                      Present this receipt to collect remaining items
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Financial Totals */}
          <div className="space-y-1 text-[11px] border-b border-dashed border-gray-300 pb-3">
            <MetaRow label="Subtotal" value={formatCurrency(subtotal, currency)} />
            {Number(discountTotal) > 0 && (
              <MetaRow label="Total Discount" value={`-${formatCurrency(discountTotal, currency)}`} />
            )}
            {Number(taxTotal) > 0 && (
              <MetaRow label="Tax / VAT" value={formatCurrency(taxTotal, currency)} />
            )}
            <div className="pt-1 border-t border-gray-300">
              <MetaRow label="TOTAL" value={formatCurrency(totalAmount, currency)} bold />
            </div>
            <MetaRow label="Amount Paid" value={formatCurrency(amountPaid, currency)} />
            {Number(balanceDue) > 0 && (
              <MetaRow label="Balance Due" value={formatCurrency(balanceDue, currency)} bold />
            )}
          </div>

          {/* QR Code & Verification Footer */}
          <div className="text-center space-y-2 pt-1">
            {receipt.qrCodeImage && (
              <img
                src={receipt.qrCodeImage}
                alt="Receipt Verification QR Code"
                className="w-28 h-28 mx-auto border border-gray-200 p-1 bg-white"
              />
            )}
            <div className="flex items-center justify-center gap-1 text-[10px] text-gray-600">
              <ShieldCheck size={12} />
              <span>Scan QR to verify authentic Storler receipt</span>
            </div>
            {receipt.notes && <p className="text-[10px] text-gray-500 italic">{receipt.notes}</p>}
            <p className="text-[11px] font-medium pt-1">{footerMessage}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetaRow({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${bold ? 'font-bold text-gray-900' : 'text-gray-700'}`}>
      <span className="text-gray-500 shrink-0">{label}</span>
      <span className="text-right break-all">{value}</span>
    </div>
  );
}
