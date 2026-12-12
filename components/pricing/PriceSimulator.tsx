'use client';

import React, { useEffect, useState } from 'react';
import { Calculator, Play, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { InfoLabel } from '@/components/ui/InfoTooltip';

export function PriceSimulator({
  priceLists = [],
  currency = 'NGN',
}: {
  priceLists: any[];
  currency: string;
}) {
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [productId, setProductId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [priceListId, setPriceListId] = useState('');
  const [unitCode, setUnitCode] = useState('BASE');
  const [quantity, setQuantity] = useState('1');
  const [requestedUnitPrice, setRequestedUnitPrice] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    Promise.all([
      api.get('/products', { params: { limit: 100 } }).catch(() => null),
      api.get('/customers', { params: { limit: 100 } }).catch(() => null),
    ]).then(([pRes, cRes]) => {
      const pList = pRes?.data?.data?.products || [];
      const cList = cRes?.data?.data?.customers || [];
      setProducts(pList);
      setCustomers(cList);
      if (pList.length > 0 && !productId) setProductId(pList[0]._id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProduct = products.find((p) => p._id === productId);
  const availableUnits = [
    { code: 'BASE', name: selectedProduct?.baseUnit?.name || selectedProduct?.unitOfMeasure || 'Base Unit', conversionFactor: 1 },
    ...(selectedProduct?.sellingUnits || []).map((u: any) => ({
      code: u.code || u.unitCode,
      name: u.name || u.unitName || u.code,
      conversionFactor: u.conversionFactor || 1,
    })),
  ];

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) return;
    setRunning(true);
    setError('');
    try {
      const res = await api.post('/pricing/evaluate', {
        customerId: customerId || null,
        priceListId: priceListId || null,
        items: [
          {
            productId,
            unitCode: unitCode || 'BASE',
            quantity: Math.max(1, Number(quantity) || 1),
            ...(requestedUnitPrice.trim() !== ''
              ? { requestedUnitPrice: Number(requestedUnitPrice), overrideReason: 'Simulator test' }
              : {}),
          },
        ],
      });
      setResult(res.data?.data || null);
    } catch (err: any) {
      setResult(null);
      setError(err.response?.data?.message || 'Pricing evaluation failed');
    } finally {
      setRunning(false);
    }
  };

  const line = result?.items?.[0];
  const summary = result?.summary;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSimulate} className="card p-6 space-y-4 lg:col-span-5">
        <div className="flex items-center gap-2">
          <Calculator size={18} className="text-[#5145CD]" />
          <h2 className="text-base font-bold text-gray-900">Live Price Resolution Simulator</h2>
        </div>
        <p className="text-xs text-gray-500">
          Test exact server-authoritative pricing via <code className="font-mono">POST /api/pricing/evaluate</code> before selling at POS.
        </p>

        <div>
          <InfoLabel infoKey="productName" required>Product</InfoLabel>
          <select
            className="input"
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setUnitCode('BASE');
            }}
            required
          >
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.sku}) — {formatCurrency(p.unitPrice || 0, currency)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <InfoLabel infoKey="unitConversion">Selling Unit</InfoLabel>
            <select className="input" value={unitCode} onChange={(e) => setUnitCode(e.target.value)}>
              {availableUnits.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.name} (×{u.conversionFactor})
                </option>
              ))}
            </select>
          </div>
          <div>
            <InfoLabel infoKey="quantityTier">Quantity</InfoLabel>
            <input
              type="number"
              min={1}
              className="input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
        </div>

        <div>
          <InfoLabel infoKey="priceList">Price List (Optional)</InfoLabel>
          <select className="input" value={priceListId} onChange={(e) => setPriceListId(e.target.value)}>
            <option value="">Use Business / Customer Default</option>
            {priceLists.map((pl) => (
              <option key={pl._id} value={pl._id}>
                {pl.name} ({pl.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <InfoLabel infoKey="customerGroup">Customer (Optional)</InfoLabel>
          <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            <option value="">Walk-in Customer</option>
            {customers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} {c.phone ? `(${c.phone})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <InfoLabel infoKey="negotiationMode">Proposed Negotiated Unit Price (Optional)</InfoLabel>
          <input
            type="number"
            step="0.01"
            min="0"
            className="input"
            placeholder="Leave blank to use automatic resolved price"
            value={requestedUnitPrice}
            onChange={(e) => setRequestedUnitPrice(e.target.value)}
          />
        </div>

        <button type="submit" disabled={running || !productId} className="btn-primary w-full justify-center">
          <Play size={15} /> {running ? 'Evaluating…' : 'Simulate Price'}
        </button>
      </form>

      <div className="card p-6 lg:col-span-7 space-y-4">
        <h3 className="text-base font-bold text-gray-900">Authoritative Pricing Breakdown</h3>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle size={15} /> {error}
          </div>
        )}

        {!line ? (
          <p className="text-sm text-gray-400 py-12 text-center">
            Select a product and click <strong>Simulate Price</strong> to inspect the exact pricing snapshot, applied discounts, tax, and approval policy.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                <div className="text-[11px] text-slate-500">Standard Price</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {formatCurrency(line.standardUnitPrice, summary?.currency || currency)}
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50 p-3 border border-indigo-200">
                <div className="text-[11px] text-indigo-600">Final Unit Price</div>
                <div className="text-sm font-bold text-indigo-900 mt-0.5">
                  {formatCurrency(line.unitPrice, summary?.currency || currency)}
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
                <div className="text-[11px] text-emerald-700">Total Discount</div>
                <div className="text-sm font-bold text-emerald-900 mt-0.5">
                  -{formatCurrency(summary?.discountTotal || 0, summary?.currency || currency)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900 p-3 text-white">
                <div className="text-[11px] text-slate-300">Grand Total</div>
                <div className="text-sm font-bold mt-0.5">
                  {formatCurrency(summary?.totalAmount || 0, summary?.currency || currency)}
                </div>
              </div>
            </div>

            {summary?.requiresApproval ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <div className="font-bold">Manager Approval Required</div>
                  <div>{summary.violations?.join(' · ') || 'Proposed price exceeds role/floor limits.'}</div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                <span>Approved automatically under current role &amp; policy limits (Config v{summary?.configVersion || 1}).</span>
              </div>
            )}

            <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 text-xs">
              <div className="flex justify-between px-3.5 py-2">
                <span className="text-gray-500">Resolved Price List</span>
                <span className="font-semibold">{line.pricingSnapshot?.priceListName || 'Default / None'}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span className="text-gray-500">Unit &amp; Stock Deduction</span>
                <span className="font-semibold">
                  {line.quantity} × {line.unitName} ({line.baseUnitQuantity} base units)
                </span>
              </div>
              <div className="flex justify-between px-3.5 py-2">
                <span className="text-gray-500">Tax ({line.taxRate}% · {line.taxInclusive ? 'Inclusive' : 'Exclusive'})</span>
                <span className="font-semibold">{formatCurrency(line.taxAmount, summary?.currency || currency)}</span>
              </div>
              {line.pricingSnapshot?.appliedTier && (
                <div className="flex justify-between px-3.5 py-2">
                  <span className="text-gray-500">Applied Quantity Tier</span>
                  <span className="font-semibold text-emerald-700">
                    {line.pricingSnapshot.appliedTier.minQty}–{line.pricingSnapshot.appliedTier.maxQty ?? '∞'} units
                  </span>
                </div>
              )}
              {(line.pricingSnapshot?.discountBreakdown || []).length > 0 && (
                <div className="px-3.5 py-2">
                  <div className="text-gray-500 mb-1">Discount Breakdown</div>
                  <ul className="space-y-1">
                    {line.pricingSnapshot.discountBreakdown.map((d: any, i: number) => (
                      <li key={i} className="flex justify-between text-[11px]">
                        <span>{d.source}: {d.label}</span>
                        <span className="font-mono font-semibold">
                          {formatCurrency(d.unitPriceBefore, summary?.currency || currency)} → {formatCurrency(d.unitPriceAfter, summary?.currency || currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default PriceSimulator;
