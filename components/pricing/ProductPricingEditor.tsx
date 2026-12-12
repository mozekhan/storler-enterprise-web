'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { ActionButton } from '@/components/ui/ActionButton';
import {
  Sliders,
  Plus,
  Trash2,
  Save,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface Props {
  productId: string;
  currency?: string;
  onUpdated?: () => void;
}

export default function ProductPricingEditor({ productId, currency = 'NGN', onUpdated }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [profile, setProfile] = useState<any>(null);
  const [prices, setPrices] = useState<any[]>([]);
  const [priceLists, setPriceLists] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/pricing/products/${productId}`, { noCache: true } as any);
      const d = res.data.data;
      setProfile(d.profile);
      setPrices(
        (d.prices || []).map((p: any) => ({
          priceListId: p.priceListId?._id || p.priceListId || '',
          variantSku: p.variantSku || '',
          unitCode: p.unitCode || 'BASE',
          unitPrice: p.unitPrice ?? 0,
          minPrice: p.minPrice ?? '',
          quantityTiers: p.quantityTiers || [],
        }))
      );
      setPriceLists(d.priceLists || []);
      if (
        (d.prices && d.prices.length > 0) ||
        (d.profile?.sellingUnits && d.profile.sellingUnits.length > 0) ||
        (d.profile?.variantPricing && d.profile.variantPricing.length > 0)
      ) {
        setAdvanced(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load product pricing');
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.put(`/pricing/products/${productId}`, {
        ...profile,
        standardPrice: Number(profile.standardPrice || 0),
        minSellingPrice: profile.minSellingPrice === '' || profile.minSellingPrice == null ? null : Number(profile.minSellingPrice),
        maxDiscountPercent: profile.maxDiscountPercent === '' || profile.maxDiscountPercent == null ? null : Number(profile.maxDiscountPercent),
        prices: prices
          .filter((p) => p.priceListId || (p.quantityTiers && p.quantityTiers.length > 0))
          .map((p) => ({
            ...p,
            priceListId: p.priceListId || null,
            unitPrice: Number(p.unitPrice || 0),
            minPrice: p.minPrice === '' || p.minPrice == null ? null : Number(p.minPrice),
            quantityTiers: (p.quantityTiers || []).map((t: any) => ({
              minQty: Number(t.minQty || 1),
              maxQty: t.maxQty === '' || t.maxQty == null ? null : Number(t.maxQty),
              unitPrice: t.unitPrice === '' || t.unitPrice == null ? null : Number(t.unitPrice),
              discountPercent: t.discountPercent === '' || t.discountPercent == null ? null : Number(t.discountPercent),
            })),
          })),
        replaceAllPrices: true,
      });
      setNotice('Product pricing saved.');
      onUpdated?.();
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save product pricing');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return <div className="card p-6 text-sm text-gray-400">Loading pricing configuration…</div>;
  }

  return (
    <div className="card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders size={18} className="text-indigo-600" />
          <div>
            <h2 className="text-base font-bold text-gray-900">Universal Product Pricing</h2>
            <p className="text-xs text-gray-500">
              Configure standard price, price lists, quantity tiers, selling units, variants & promotions
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            {advanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {advanced ? 'Simple Mode' : 'Advanced Mode'}
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className="btn-primary text-xs">
            <Save size={14} /> {saving ? 'Saving…' : 'Save Pricing'}
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-center gap-1.5">
          <CheckCircle2 size={14} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-center gap-1.5">
          <AlertTriangle size={14} /> {error}
        </div>
      )}

      {/* SIMPLE MODE */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="label">Pricing Mode</label>
          <select
            className="input"
            value={profile.pricingMode || 'INHERIT_BUSINESS'}
            onChange={(e) => setProfile({ ...profile, pricingMode: e.target.value })}
          >
            <option value="INHERIT_BUSINESS">Inherit Business Default</option>
            <option value="FIXED">Fixed Price</option>
            <option value="NEGOTIABLE">Negotiable / Bargain</option>
            <option value="MULTI_LIST">Multiple Price Lists</option>
            <option value="TIERED">Quantity Tiered</option>
            <option value="HYBRID">Hybrid (Combined)</option>
          </select>
        </div>
        <div>
          <label className="label">Standard Selling Price ({currency})</label>
          <input
            type="number"
            step="0.01"
            className="input"
            value={profile.standardPrice ?? 0}
            onChange={(e) => setProfile({ ...profile, standardPrice: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Min Permitted Price ({currency})</label>
          <input
            type="number"
            step="0.01"
            className="input"
            placeholder="Optional floor"
            value={profile.minSellingPrice ?? ''}
            onChange={(e) => setProfile({ ...profile, minSellingPrice: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Negotiation Override</label>
          <select
            className="input"
            value={profile.negotiationModeOverride || 'INHERIT'}
            onChange={(e) => setProfile({ ...profile, negotiationModeOverride: e.target.value })}
          >
            <option value="INHERIT">Inherit Business Policy</option>
            <option value="DISABLED">Disabled</option>
            <option value="CONTROLLED">Controlled</option>
            <option value="FLEXIBLE_WITH_APPROVAL">Flexible with Approval</option>
          </select>
        </div>
      </div>

      {/* ADVANCED MODE */}
      {advanced && (
        <div className="space-y-6 pt-4 border-t border-gray-100">
          {/* Price Lists & Quantity Tiers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Price Lists & Quantity Tiers</h3>
              <button
                type="button"
                onClick={() =>
                  setPrices([
                    ...prices,
                    {
                      priceListId: priceLists[0]?._id || '',
                      variantSku: '',
                      unitCode: 'BASE',
                      unitPrice: profile.standardPrice || 0,
                      minPrice: '',
                      quantityTiers: [],
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                <Plus size={14} /> Add Price List Entry
              </button>
            </div>
            {prices.map((entry, idx) => (
              <div key={idx} className="rounded-xl border border-gray-200 p-4 space-y-3 bg-gray-50/50">
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="label">Price List</label>
                    <select
                      className="input"
                      value={entry.priceListId}
                      onChange={(e) => {
                        const next = [...prices];
                        next[idx] = { ...entry, priceListId: e.target.value };
                        setPrices(next);
                      }}
                    >
                      <option value="">Base / Default</option>
                      {priceLists.map((pl) => (
                        <option key={pl._id} value={pl._id}>{pl.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Unit Code</label>
                    <input
                      className="input uppercase font-mono"
                      placeholder="BASE / PACK / CARTON"
                      value={entry.unitCode}
                      onChange={(e) => {
                        const next = [...prices];
                        next[idx] = { ...entry, unitCode: e.target.value.toUpperCase() };
                        setPrices(next);
                      }}
                    />
                  </div>
                  <div>
                    <label className="label">Unit Price ({currency})</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={entry.unitPrice}
                      onChange={(e) => {
                        const next = [...prices];
                        next[idx] = { ...entry, unitPrice: e.target.value };
                        setPrices(next);
                      }}
                    />
                  </div>
                  <div>
                    <label className="label">Min Price</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={entry.minPrice}
                      onChange={(e) => {
                        const next = [...prices];
                        next[idx] = { ...entry, minPrice: e.target.value };
                        setPrices(next);
                      }}
                    />
                  </div>
                  <div className="flex justify-end">
                    <ActionButton
                      variant="delete"
                      title="Remove Price Entry"
                      onClick={() => setPrices(prices.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={18} />
                    </ActionButton>
                  </div>
                </div>

                {/* Quantity Tiers for this Price List */}
                <div className="pl-3 border-l-2 border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-600">Quantity Tiers</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...prices];
                        next[idx] = {
                          ...entry,
                          quantityTiers: [...(entry.quantityTiers || []), { minQty: 10, maxQty: '', unitPrice: entry.unitPrice, discountPercent: '' }],
                        };
                        setPrices(next);
                      }}
                      className="text-xs font-semibold text-indigo-600"
                    >
                      + Add Tier
                    </button>
                  </div>
                  {(entry.quantityTiers || []).map((t: any, ti: number) => (
                    <div key={ti} className="grid grid-cols-4 gap-2 items-center">
                      <input
                        type="number"
                        className="input text-xs"
                        placeholder="Min Qty"
                        value={t.minQty}
                        onChange={(e) => {
                          const next = [...prices];
                          const tiers = [...entry.quantityTiers];
                          tiers[ti] = { ...t, minQty: e.target.value };
                          next[idx] = { ...entry, quantityTiers: tiers };
                          setPrices(next);
                        }}
                      />
                      <input
                        type="number"
                        className="input text-xs"
                        placeholder="Max Qty (blank = ∞)"
                        value={t.maxQty ?? ''}
                        onChange={(e) => {
                          const next = [...prices];
                          const tiers = [...entry.quantityTiers];
                          tiers[ti] = { ...t, maxQty: e.target.value };
                          next[idx] = { ...entry, quantityTiers: tiers };
                          setPrices(next);
                        }}
                      />
                      <input
                        type="number"
                        step="0.01"
                        className="input text-xs"
                        placeholder={`Tier Unit Price (${currency})`}
                        value={t.unitPrice ?? ''}
                        onChange={(e) => {
                          const next = [...prices];
                          const tiers = [...entry.quantityTiers];
                          tiers[ti] = { ...t, unitPrice: e.target.value };
                          next[idx] = { ...entry, quantityTiers: tiers };
                          setPrices(next);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...prices];
                          next[idx] = {
                            ...entry,
                            quantityTiers: entry.quantityTiers.filter((_: any, i: number) => i !== ti),
                          };
                          setPrices(next);
                        }}
                        className="text-xs text-red-600 font-semibold text-right"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Alternative Selling Units & Packaging */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Alternative Selling Units & Packaging</h3>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    sellingUnits: [
                      ...(profile.sellingUnits || []),
                      { code: 'PACK', name: 'Pack', conversionFactor: 6, standardPrice: Number(profile.standardPrice || 0) * 6, isActive: true },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600"
              >
                <Plus size={14} /> Add Selling Unit
              </button>
            </div>
            {(profile.sellingUnits || []).map((u: any, ui: number) => (
              <div key={ui} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end bg-gray-50 p-3 rounded-xl border border-gray-200">
                <div>
                  <label className="label">Code</label>
                  <input
                    className="input uppercase font-mono"
                    value={u.code}
                    onChange={(e) => {
                      const next = [...profile.sellingUnits];
                      next[ui] = { ...u, code: e.target.value.toUpperCase() };
                      setProfile({ ...profile, sellingUnits: next });
                    }}
                  />
                </div>
                <div>
                  <label className="label">Unit Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Carton (24)"
                    value={u.name}
                    onChange={(e) => {
                      const next = [...profile.sellingUnits];
                      next[ui] = { ...u, name: e.target.value };
                      setProfile({ ...profile, sellingUnits: next });
                    }}
                  />
                </div>
                <div>
                  <label className="label">Base Units / Qty</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={u.conversionFactor}
                    onChange={(e) => {
                      const next = [...profile.sellingUnits];
                      next[ui] = { ...u, conversionFactor: Number(e.target.value) };
                      setProfile({ ...profile, sellingUnits: next });
                    }}
                  />
                </div>
                <div>
                  <label className="label">Selling Price ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={u.standardPrice}
                    onChange={(e) => {
                      const next = [...profile.sellingUnits];
                      next[ui] = { ...u, standardPrice: Number(e.target.value) };
                      setProfile({ ...profile, sellingUnits: next });
                    }}
                  />
                </div>
                <div className="flex justify-end">
                  <ActionButton
                    variant="delete"
                    title="Remove Unit"
                    onClick={() =>
                      setProfile({
                        ...profile,
                        sellingUnits: profile.sellingUnits.filter((_: any, i: number) => i !== ui),
                      })
                    }
                  >
                    <Trash2 size={18} />
                  </ActionButton>
                </div>
              </div>
            ))}
          </div>

          {/* Product-Level Promotional Price */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Product Promotional Price</h3>
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={Boolean(profile.promotionalPrice?.isActive)}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      promotionalPrice: { ...(profile.promotionalPrice || {}), isActive: e.target.checked },
                    })
                  }
                />
                Enable Promotion
              </label>
            </div>
            {profile.promotionalPrice?.isActive && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="label">Promo Price ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={profile.promotionalPrice?.price ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, price: Number(e.target.value) },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label">Label</label>
                  <input
                    className="input"
                    placeholder="e.g. Holiday Promo"
                    value={profile.promotionalPrice?.label || ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, label: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    className="input"
                    value={profile.promotionalPrice?.startDate ? String(profile.promotionalPrice.startDate).slice(0, 10) : ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, startDate: e.target.value || null },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input
                    type="date"
                    className="input"
                    value={profile.promotionalPrice?.endDate ? String(profile.promotionalPrice.endDate).slice(0, 10) : ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        promotionalPrice: { ...profile.promotionalPrice, endDate: e.target.value || null },
                      })
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
