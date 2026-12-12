'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import { InfoLabel, InfoTooltip } from '@/components/ui/InfoTooltip';
import { SelectWithInfo } from '@/components/ui/SelectWithInfo';
import { PriceSimulator } from '@/components/pricing/PriceSimulator';
import { OPTION_HELP } from '@/lib/fieldHelp';
import {
  Sliders,
  Tags,
  Sparkles,
  ShieldCheck,
  History,
  Calculator,
  Plus,
  Edit3,
  Power,
  Trash2,
  Check,
  XCircle,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

type TabKey = 'settings' | 'lists' | 'rules' | 'approvals' | 'simulator' | 'audit';

const ALL_METHODS = [
  { code: 'FIXED', label: 'Fixed Pricing' },
  { code: 'NEGOTIABLE', label: 'Negotiable / Bargain' },
  { code: 'MULTI_LIST', label: 'Multiple Price Lists' },
  { code: 'TIERED', label: 'Quantity Tiers' },
  { code: 'CUSTOMER_SPECIFIC', label: 'Customer / Contract Pricing' },
  { code: 'PROMOTIONAL', label: 'Promotional / Time-Based' },
  { code: 'VARIANT', label: 'Variant-Specific Pricing' },
  { code: 'MULTI_UNIT', label: 'Alternative Units / Packaging' },
];

export default function PricingEnginePage() {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';
  const [tab, setTab] = useState<TabKey>('settings');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Data states
  const [settings, setSettings] = useState<any>(null);
  const [priceLists, setPriceLists] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [approvalStatusFilter, setApprovalStatusFilter] = useState('PENDING');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Modals / forms
  const [listFormOpen, setListFormOpen] = useState(false);
  const [editingList, setEditingList] = useState<any>(null);
  const [listForm, setListForm] = useState({
    name: '',
    code: '',
    description: '',
    currency,
    priority: '100',
    isDefault: false,
  });

  const [ruleFormOpen, setRuleFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    ruleType: 'PROMOTION',
    discountType: 'PERCENT',
    value: '10',
    minQuantity: '',
    minOrderAmount: '',
    minDistinctProducts: '',
    startDate: '',
    endDate: '',
    priority: '100',
    stackable: true,
    exclusive: false,
  });

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sRes, plRes, rRes, aRes, alRes] = await Promise.all([
        api.get('/pricing/settings', { noCache: true } as any),
        api.get('/pricing/price-lists', { params: { includeInactive: 'true' }, noCache: true } as any),
        api.get('/pricing/rules', { params: { includeInactive: 'true' }, noCache: true } as any),
        api.get('/pricing/approvals', { params: { status: approvalStatusFilter || undefined }, noCache: true } as any),
        api.get('/pricing/audit-logs', { params: { limit: 40 }, noCache: true } as any),
      ]);
      setSettings(sRes.data.data);
      setPriceLists(plRes.data.data?.priceLists || []);
      setRules(rRes.data.data?.rules || []);
      setApprovals(aRes.data.data?.approvals || []);
      setAuditLogs(alRes.data.data?.logs || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load pricing configuration');
    } finally {
      setLoading(false);
    }
  }, [approvalStatusFilter]);

  useEffect(() => {
    if (activeBusiness) loadAll();
  }, [activeBusiness, loadAll]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await api.put('/pricing/settings', settings);
      setSettings(res.data.data);
      setNotice('Pricing settings saved successfully.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save pricing settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleMethod = (code: string) => {
    if (!settings) return;
    const current: string[] = settings.enabledMethods || [];
    const next = current.includes(code)
      ? current.filter((m) => m !== code)
      : [...current, code];
    setSettings({ ...settings, enabledMethods: next });
  };

  const openCreateList = () => {
    setEditingList(null);
    setListForm({ name: '', code: '', description: '', currency, priority: '100', isDefault: false });
    setListFormOpen(true);
  };

  const openEditList = (pl: any) => {
    setEditingList(pl);
    setListForm({
      name: pl.name || '',
      code: pl.code || '',
      description: pl.description || '',
      currency: pl.currency || currency,
      priority: String(pl.priority ?? 100),
      isDefault: Boolean(pl.isDefault),
    });
    setListFormOpen(true);
  };

  const handleSaveList = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...listForm,
        priority: Number(listForm.priority || 100),
      };
      if (editingList) {
        await api.put(`/pricing/price-lists/${editingList._id}`, payload);
        setNotice(`Updated price list "${listForm.name}".`);
      } else {
        await api.post('/pricing/price-lists', payload);
        setNotice(`Created price list "${listForm.name}".`);
      }
      setListFormOpen(false);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save price list');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleList = async (pl: any) => {
    try {
      await api.patch(`/pricing/price-lists/${pl._id}/toggle`);
      setNotice(`Price list "${pl.name}" ${pl.isActive ? 'deactivated' : 'activated'}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update price list');
    }
  };

  const handleDeleteList = async (pl: any) => {
    if (!confirm(`Delete price list "${pl.name}"? All product prices on this list will be removed.`)) return;
    try {
      await api.delete(`/pricing/price-lists/${pl._id}`);
      setNotice(`Deleted price list "${pl.name}".`);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete price list');
    }
  };

  const openCreateRule = () => {
    setEditingRule(null);
    setRuleForm({
      name: '',
      ruleType: 'PROMOTION',
      discountType: 'PERCENT',
      value: '10',
      minQuantity: '',
      minOrderAmount: '',
      minDistinctProducts: '',
      startDate: '',
      endDate: '',
      priority: '100',
      stackable: true,
      exclusive: false,
    });
    setRuleFormOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: ruleForm.name,
        ruleType: ruleForm.ruleType,
        priority: Number(ruleForm.priority || 100),
        stackable: ruleForm.stackable,
        exclusive: ruleForm.exclusive,
        startDate: ruleForm.startDate || null,
        endDate: ruleForm.endDate || null,
        conditions: {
          minQuantity: ruleForm.minQuantity ? Number(ruleForm.minQuantity) : null,
          minOrderAmount: ruleForm.minOrderAmount ? Number(ruleForm.minOrderAmount) : null,
          minDistinctProducts: ruleForm.minDistinctProducts ? Number(ruleForm.minDistinctProducts) : null,
        },
        action: {
          discountType: ruleForm.discountType,
          value: Number(ruleForm.value || 0),
        },
      };
      if (editingRule) {
        await api.put(`/pricing/rules/${editingRule._id}`, payload);
        setNotice(`Updated rule "${ruleForm.name}".`);
      } else {
        await api.post('/pricing/rules', payload);
        setNotice(`Created pricing rule "${ruleForm.name}".`);
      }
      setRuleFormOpen(false);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save pricing rule');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (r: any) => {
    if (!confirm(`Delete pricing rule "${r.name}"?`)) return;
    try {
      await api.delete(`/pricing/rules/${r._id}`);
      setNotice(`Deleted pricing rule "${r.name}".`);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete pricing rule');
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await api.post(`/pricing/approvals/${id}/approve`, { reviewNotes: 'Approved from Enterprise Dashboard' });
      setNotice('Price override approved. Single-use approval token generated.');
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Approval failed');
    }
  };

  const handleReject = async (id: string) => {
    if (!rejectionReason.trim()) {
      setError('Please enter a rejection reason.');
      return;
    }
    try {
      await api.post(`/pricing/approvals/${id}/reject`, { rejectionReason: rejectionReason.trim() });
      setRejectingId(null);
      setRejectionReason('');
      setNotice('Price override rejected.');
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Rejection failed');
    }
  };

  const tabs: { key: TabKey; label: string; icon: any; badge?: number }[] = [
    { key: 'settings', label: 'Pricing Settings', icon: Sliders },
    { key: 'lists', label: 'Price Lists', icon: Tags, badge: priceLists.length },
    { key: 'rules', label: 'Promotions & Rules', icon: Sparkles, badge: rules.length },
    {
      key: 'approvals',
      label: 'Approvals',
      icon: ShieldCheck,
      badge: approvals.filter((a) => a.status === 'PENDING').length,
    },
    { key: 'simulator', label: 'Price Simulator', icon: Calculator },
    { key: 'audit', label: 'Audit History', icon: History },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Universal Pricing Engine</h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure pricing models, dynamic price lists, promotions, negotiation limits, and approvals
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Icon size={16} />
              {t.label}
              {t.badge !== undefined && t.badge > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="card p-12 text-center text-gray-400">Loading pricing engine…</div>
      ) : (
        <>
          {/* TAB 1: SETTINGS */}
          {tab === 'settings' && settings && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6 space-y-4">
                  <h2 className="text-base font-bold text-gray-900">Core Pricing Model</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Default Pricing Method</label>
                      <select
                        className="input"
                        value={settings.defaultPricingMethod || 'FIXED'}
                        onChange={(e) => setSettings({ ...settings, defaultPricingMethod: e.target.value })}
                      >
                        {ALL_METHODS.map((m) => (
                          <option key={m.code} value={m.code}>{m.label}</option>
                        ))}
                        <option value="HYBRID">Hybrid (Combined)</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Default Price List</label>
                      <select
                        className="input"
                        value={settings.defaultPriceListId?._id || settings.defaultPriceListId || ''}
                        onChange={(e) => setSettings({ ...settings, defaultPriceListId: e.target.value || null })}
                      >
                        <option value="">None (Product Standard Price)</option>
                        {priceLists.filter((p) => p.isActive).map((pl) => (
                          <option key={pl._id} value={pl._id}>{pl.name} ({pl.code})</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="label">Enabled Pricing Methods</label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      {ALL_METHODS.map((m) => (
                        <label
                          key={m.code}
                          className="flex items-center gap-2 text-xs font-medium text-gray-700 bg-gray-50 rounded-lg px-3 py-2 border border-gray-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={(settings.enabledMethods || []).includes(m.code)}
                            onChange={() => toggleMethod(m.code)}
                          />
                          {m.label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card p-6 space-y-4">
                  <h2 className="text-base font-bold text-gray-900">Negotiation, Floor & Stacking Policies</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SelectWithInfo
                      label="Negotiation Mode"
                      infoKey="negotiationMode"
                      value={settings.negotiation?.mode || 'CONTROLLED'}
                      options={[
                        { value: 'DISABLED', label: 'Disabled (Fixed prices only)', description: OPTION_HELP.negotiationMode.DISABLED },
                        { value: 'CONTROLLED', label: 'Controlled (Within role limits)', description: OPTION_HELP.negotiationMode.CONTROLLED },
                        { value: 'FLEXIBLE_WITH_APPROVAL', label: 'Flexible with Manager Approval', description: OPTION_HELP.negotiationMode.FLEXIBLE_WITH_APPROVAL },
                      ]}
                      onChange={(val) =>
                        setSettings({
                          ...settings,
                          negotiation: { ...settings.negotiation, mode: val },
                        })
                      }
                    />
                    <SelectWithInfo
                      label="Discount Stacking Mode"
                      infoKey="discountStacking"
                      value={settings.discountStacking?.mode || 'PRIORITY_FIRST'}
                      options={[
                        { value: 'PRIORITY_FIRST', label: 'Priority First (Deterministic)', description: OPTION_HELP.stackingMode.PRIORITY_FIRST },
                        { value: 'BEST_PRICE', label: 'Best Price for Customer', description: OPTION_HELP.stackingMode.BEST_PRICE },
                        { value: 'STACK_ALL', label: 'Stack Eligible Discounts', description: OPTION_HELP.stackingMode.STACK_ALL },
                        { value: 'EXCLUSIVE', label: 'Exclusive (Single Rule Only)', description: OPTION_HELP.stackingMode.EXCLUSIVE },
                      ]}
                      onChange={(val) =>
                        setSettings({
                          ...settings,
                          discountStacking: { ...settings.discountStacking, mode: val },
                        })
                      }
                    />
                    <div>
                      <InfoLabel infoKey="maxCombinedDiscount">Max Combined Discount (%)</InfoLabel>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="input"
                        value={settings.discountStacking?.maxCombinedDiscountPercent ?? 50}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            discountStacking: {
                              ...settings.discountStacking,
                              maxCombinedDiscountPercent: Number(e.target.value),
                            },
                          })
                        }
                      />
                    </div>
                    <SelectWithInfo
                      label="Quantity Tier Scope"
                      infoKey="quantityTier"
                      value={settings.quantityPricing?.evaluationScope || 'PER_LINE'}
                      options={[
                        { value: 'PER_LINE', label: 'Per Line Item', description: 'Evaluates tier thresholds against each individual cart line quantity.' },
                        { value: 'PER_PRODUCT', label: 'Per Product Across Cart', description: 'Sums quantities of the same product across variants/units.' },
                        { value: 'PER_ORDER', label: 'Total Order Quantity', description: 'Applies quantity tiers based on total units in the entire order.' },
                      ]}
                      onChange={(val) =>
                        setSettings({
                          ...settings,
                          quantityPricing: { ...settings.quantityPricing, evaluationScope: val },
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={settings.minimumPricePolicy?.enforceMinSellingPrice !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            minimumPricePolicy: {
                              ...settings.minimumPricePolicy,
                              enforceMinSellingPrice: e.target.checked,
                            },
                          })
                        }
                      />
                      Enforce Minimum Selling Price
                      <InfoTooltip infoKey="enforceMinSellingPrice" />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={settings.minimumPricePolicy?.blockBelowCost !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            minimumPricePolicy: {
                              ...settings.minimumPricePolicy,
                              blockBelowCost: e.target.checked,
                            },
                          })
                        }
                      />
                      Block Sales Below Cost
                      <InfoTooltip infoKey="blockBelowCost" />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={Boolean(settings.taxConfig?.taxInclusive)}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            taxConfig: { ...settings.taxConfig, taxInclusive: e.target.checked },
                          })
                        }
                      />
                      Tax-Inclusive Pricing
                      <InfoTooltip infoKey="taxInclusive" />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-gray-700">
                      <input
                        type="checkbox"
                        checked={settings.quantityPricing?.allowMixedProductBundles !== false}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            quantityPricing: {
                              ...settings.quantityPricing,
                              allowMixedProductBundles: e.target.checked,
                            },
                          })
                        }
                      />
                      Allow Mixed-Product Bundles
                    </label>
                  </div>
                </div>
              </div>

              {/* Role Discount Limits */}
              <div className="card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">Role Discount & Override Limits</h2>
                    <p className="text-xs text-gray-500">
                      Any negotiated price exceeding these limits requires manager approval.
                    </p>
                  </div>
                  <button onClick={handleSaveSettings} disabled={saving} className="btn-primary text-sm">
                    <Save size={16} /> {saving ? 'Saving…' : 'Save Pricing Settings'}
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="table-header">Role</th>
                        <th className="table-header">Max Discount (%)</th>
                        <th className="table-header">Below Min Price</th>
                        <th className="table-header">Below Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(settings.negotiation?.roleLimits || []).map((rl: any, idx: number) => (
                        <tr key={rl.role}>
                          <td className="table-cell font-medium text-gray-900">
                            {rl.role.replace(/_/g, ' ')}
                          </td>
                          <td className="table-cell">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              className="input w-28"
                              value={rl.maxDiscountPercent ?? 0}
                              onChange={(e) => {
                                const next = [...(settings.negotiation?.roleLimits || [])];
                                next[idx] = { ...rl, maxDiscountPercent: Number(e.target.value) };
                                setSettings({
                                  ...settings,
                                  negotiation: { ...settings.negotiation, roleLimits: next },
                                });
                              }}
                            />
                          </td>
                          <td className="table-cell">
                            <input
                              type="checkbox"
                              checked={Boolean(rl.canSellBelowMinPrice)}
                              onChange={(e) => {
                                const next = [...(settings.negotiation?.roleLimits || [])];
                                next[idx] = { ...rl, canSellBelowMinPrice: e.target.checked };
                                setSettings({
                                  ...settings,
                                  negotiation: { ...settings.negotiation, roleLimits: next },
                                });
                              }}
                            />
                          </td>
                          <td className="table-cell">
                            <input
                              type="checkbox"
                              checked={Boolean(rl.canSellBelowCost)}
                              onChange={(e) => {
                                const next = [...(settings.negotiation?.roleLimits || [])];
                                next[idx] = { ...rl, canSellBelowCost: e.target.checked };
                                setSettings({
                                  ...settings,
                                  negotiation: { ...settings.negotiation, roleLimits: next },
                                });
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRICE LISTS */}
          {tab === 'lists' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  Create unlimited custom price lists (Retail, Wholesale, Distributor, VIP, Export, etc.).
                </p>
                <button onClick={openCreateList} className="btn-primary text-sm">
                  <Plus size={16} /> New Price List
                </button>
              </div>

              {listFormOpen && (
                <form onSubmit={handleSaveList} className="card p-5 space-y-4 border-indigo-200">
                  <h3 className="font-bold text-gray-900">
                    {editingList ? `Edit "${editingList.name}"` : 'Create Custom Price List'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="label">Name *</label>
                      <input
                        className="input"
                        required
                        placeholder="e.g. Wholesale Tier A"
                        value={listForm.name}
                        onChange={(e) => setListForm({ ...listForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label">Code</label>
                      <input
                        className="input font-mono"
                        placeholder="e.g. WHOLESALE_A"
                        disabled={Boolean(editingList)}
                        value={listForm.code}
                        onChange={(e) => setListForm({ ...listForm, code: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <div>
                      <label className="label">Priority (lower = higher)</label>
                      <input
                        type="number"
                        className="input"
                        value={listForm.priority}
                        onChange={(e) => setListForm({ ...listForm, priority: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={listForm.isDefault}
                        onChange={(e) => setListForm({ ...listForm, isDefault: e.target.checked })}
                      />
                      Set as Default Business Price List
                    </label>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setListFormOpen(false)} className="btn-ghost text-sm">
                        Cancel
                      </button>
                      <button type="submit" disabled={saving} className="btn-primary text-sm">
                        {saving ? 'Saving…' : 'Save Price List'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="table-header">Name</th>
                        <th className="table-header">Code</th>
                        <th className="table-header">Currency</th>
                        <th className="table-header">Priority</th>
                        <th className="table-header">Status</th>
                        <th className="table-header text-right whitespace-nowrap min-w-[160px]">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {priceLists.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                            No custom price lists yet. Click &ldquo;New Price List&rdquo; to create one.
                          </td>
                        </tr>
                      ) : (
                        priceLists.map((pl) => (
                          <tr key={pl._id} className="hover:bg-gray-50">
                            <td className="table-cell font-semibold text-gray-900">
                              {pl.name}{' '}
                              {pl.isDefault && (
                                <span className="ml-1 badge bg-indigo-100 text-indigo-700">Default</span>
                              )}
                            </td>
                            <td className="table-cell font-mono text-xs text-gray-600">{pl.code}</td>
                            <td className="table-cell">{pl.currency}</td>
                            <td className="table-cell">{pl.priority}</td>
                            <td className="table-cell">
                              <span
                                className={`badge ${
                                  pl.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {pl.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="table-cell text-right whitespace-nowrap">
                              <ActionButtonGroup>
                                <ActionButton variant="edit" onClick={() => openEditList(pl)} title="Edit Price List">
                                  <Edit3 size={18} />
                                </ActionButton>
                                <ActionButton
                                  variant={pl.isActive ? 'deactivate' : 'activate'}
                                  onClick={() => handleToggleList(pl)}
                                  title={pl.isActive ? 'Deactivate Price List' : 'Activate Price List'}
                                >
                                  <Power size={18} />
                                </ActionButton>
                                {!pl.isDefault && (
                                  <ActionButton variant="delete" onClick={() => handleDeleteList(pl)} title="Delete Price List">
                                    <Trash2 size={18} />
                                  </ActionButton>
                                )}
                              </ActionButtonGroup>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PROMOTIONS & RULES */}
          {tab === 'rules' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  Configure time-based promotions, mixed-product bundles, and order-threshold discounts.
                </p>
                <button onClick={openCreateRule} className="btn-primary text-sm">
                  <Plus size={16} /> New Pricing Rule
                </button>
              </div>

              {ruleFormOpen && (
                <form onSubmit={handleSaveRule} className="card p-5 space-y-4 border-indigo-200">
                  <h3 className="font-bold text-gray-900">Create Pricing Rule</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="label">Rule Name *</label>
                      <input
                        className="input"
                        required
                        placeholder="e.g. Weekend 10% Flash Sale"
                        value={ruleForm.name}
                        onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label">Rule Type</label>
                      <select
                        className="input"
                        value={ruleForm.ruleType}
                        onChange={(e) => setRuleForm({ ...ruleForm, ruleType: e.target.value })}
                      >
                        <option value="PROMOTION">Promotion (Time-Based)</option>
                        <option value="QUANTITY_TIER">Quantity Tier</option>
                        <option value="ORDER_THRESHOLD">Order Threshold Discount</option>
                        <option value="MIXED_BUNDLE">Mixed-Product Bundle</option>
                        <option value="CATEGORY_DISCOUNT">Category Discount</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Discount Action</label>
                      <div className="flex gap-2">
                        <select
                          className="input w-1/2"
                          value={ruleForm.discountType}
                          onChange={(e) => setRuleForm({ ...ruleForm, discountType: e.target.value })}
                        >
                          <option value="PERCENT">% Off</option>
                          <option value="FIXED_AMOUNT">Fixed Off</option>
                          <option value="FIXED_UNIT_PRICE">Fixed Unit Price</option>
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          className="input w-1/2"
                          required
                          value={ruleForm.value}
                          onChange={(e) => setRuleForm({ ...ruleForm, value: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="label">Min Quantity (optional)</label>
                      <input
                        type="number"
                        className="input"
                        placeholder="e.g. 10"
                        value={ruleForm.minQuantity}
                        onChange={(e) => setRuleForm({ ...ruleForm, minQuantity: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label">Start Date</label>
                      <input
                        type="date"
                        className="input"
                        value={ruleForm.startDate}
                        onChange={(e) => setRuleForm({ ...ruleForm, startDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label">End Date</label>
                      <input
                        type="date"
                        className="input"
                        value={ruleForm.endDate}
                        onChange={(e) => setRuleForm({ ...ruleForm, endDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setRuleFormOpen(false)} className="btn-ghost text-sm">
                      Cancel
                    </button>
                    <button type="submit" disabled={saving} className="btn-primary text-sm">
                      {saving ? 'Saving…' : 'Save Rule'}
                    </button>
                  </div>
                </form>
              )}

              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="table-header">Rule</th>
                        <th className="table-header">Type</th>
                        <th className="table-header">Action</th>
                        <th className="table-header">Schedule</th>
                        <th className="table-header">Status</th>
                        <th className="table-header text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rules.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                            No pricing rules configured yet.
                          </td>
                        </tr>
                      ) : (
                        rules.map((r) => (
                          <tr key={r._id} className="hover:bg-gray-50">
                            <td className="table-cell font-semibold text-gray-900">{r.name}</td>
                            <td className="table-cell">
                              <span className="badge bg-indigo-50 text-indigo-700">{r.ruleType.replace(/_/g, ' ')}</span>
                            </td>
                            <td className="table-cell font-medium">
                              {r.action?.discountType === 'PERCENT'
                                ? `${r.action.value}% off`
                                : `${formatCurrency(r.action?.value || 0, currency)} (${r.action?.discountType})`}
                            </td>
                            <td className="table-cell text-xs text-gray-500">
                              {r.startDate ? formatDate(r.startDate) : 'Immediate'} →{' '}
                              {r.endDate ? formatDate(r.endDate) : 'No expiry'}
                            </td>
                            <td className="table-cell">
                              <span className={`badge ${r.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                                {r.isActive ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="table-cell text-right whitespace-nowrap">
                              <ActionButtonGroup>
                                <ActionButton
                                  variant="edit"
                                  onClick={() => {
                                    setEditingRule(r);
                                    setRuleForm({
                                      name: r.name || '',
                                      ruleType: r.ruleType || 'PROMOTION',
                                      discountType: r.action?.discountType || 'PERCENT',
                                      value: String(r.action?.value ?? 10),
                                      minQuantity: r.conditions?.minQuantity != null ? String(r.conditions.minQuantity) : '',
                                      minOrderAmount: r.conditions?.minOrderAmount != null ? String(r.conditions.minOrderAmount) : '',
                                      minDistinctProducts: r.conditions?.minDistinctProducts != null ? String(r.conditions.minDistinctProducts) : '',
                                      startDate: r.startDate ? String(r.startDate).slice(0, 10) : '',
                                      endDate: r.endDate ? String(r.endDate).slice(0, 10) : '',
                                      priority: String(r.priority ?? 100),
                                      stackable: r.stackable !== false,
                                      exclusive: Boolean(r.exclusive),
                                    });
                                    setRuleFormOpen(true);
                                  }}
                                  title="Edit Rule"
                                >
                                  <Edit3 size={16} />
                                </ActionButton>
                                <ActionButton variant="delete" onClick={() => handleDeleteRule(r)} title="Delete Rule">
                                  <Trash2 size={16} />
                                </ActionButton>
                              </ActionButtonGroup>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: APPROVALS */}
          {tab === 'approvals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <select
                  className="input w-auto"
                  value={approvalStatusFilter}
                  onChange={(e) => setApprovalStatusFilter(e.target.value)}
                >
                  <option value="PENDING">Pending Approvals</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="CONSUMED">Consumed</option>
                  <option value="">All Statuses</option>
                </select>
              </div>

              <div className="space-y-3">
                {approvals.length === 0 ? (
                  <div className="card p-10 text-center text-gray-400">No approval requests in this status.</div>
                ) : (
                  approvals.map((a) => (
                    <div key={a._id} className="card p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900">
                              {a.requestedBy?.firstName} {a.requestedBy?.lastName}
                            </span>
                            <span className="badge bg-gray-100 text-gray-600">{a.contextType}</span>
                            <span
                              className={`badge ${
                                a.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-800'
                                  : a.status === 'APPROVED' || a.status === 'CONSUMED'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {a.status}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Reason: <span className="text-gray-800 font-medium">{a.reason}</span> · Discount:{' '}
                            <span className="text-red-600 font-semibold">
                              {formatCurrency(a.totalDiscountAmount || 0, a.currency || currency)}
                            </span>
                          </p>
                        </div>
                        {a.status === 'PENDING' && (
                          <ActionButtonGroup>
                            <ActionButton variant="activate" onClick={() => handleApprove(a._id)} title="Approve Override">
                              <Check size={18} />
                            </ActionButton>
                            <ActionButton variant="delete" onClick={() => setRejectingId(a._id)} title="Reject Override">
                              <XCircle size={18} />
                            </ActionButton>
                          </ActionButtonGroup>
                        )}
                      </div>

                      {rejectingId === a._id && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                          <input
                            className="input flex-1"
                            placeholder="Enter rejection reason..."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                          />
                          <button onClick={() => handleReject(a._id)} className="btn-primary bg-red-600 text-sm">
                            Confirm Reject
                          </button>
                          <button onClick={() => setRejectingId(null)} className="btn-ghost text-sm">
                            Cancel
                          </button>
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left">Item</th>
                              <th className="px-3 py-2 text-right">Qty</th>
                              <th className="px-3 py-2 text-right">Standard</th>
                              <th className="px-3 py-2 text-right">Requested</th>
                              <th className="px-3 py-2 text-left">Flags</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {(a.items || []).map((it: any, i: number) => (
                              <tr key={i}>
                                <td className="px-3 py-2 font-medium">{it.productName}</td>
                                <td className="px-3 py-2 text-right">{it.quantity} ({it.unitCode})</td>
                                <td className="px-3 py-2 text-right">{formatCurrency(it.standardUnitPrice, currency)}</td>
                                <td className="px-3 py-2 text-right font-semibold text-indigo-700">
                                  {formatCurrency(it.requestedUnitPrice, currency)}
                                </td>
                                <td className="px-3 py-2 text-red-600">
                                  {(it.violations || []).join('; ') || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOGS */}
          {tab === 'simulator' && (
            <PriceSimulator priceLists={priceLists} currency={currency} />
          )}

          {tab === 'audit' && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="table-header">Date</th>
                      <th className="table-header">Actor</th>
                      <th className="table-header">Entity</th>
                      <th className="table-header">Action</th>
                      <th className="table-header">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                          No pricing audit logs recorded yet.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map((l) => (
                        <tr key={l._id} className="hover:bg-gray-50">
                          <td className="table-cell text-xs text-gray-500 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                          <td className="table-cell font-medium text-gray-900">{l.actorName || 'System'}</td>
                          <td className="table-cell text-xs font-mono text-gray-600">{l.entityType}</td>
                          <td className="table-cell">
                            <span className="badge bg-indigo-50 text-indigo-700">{l.action}</span>
                          </td>
                          <td className="table-cell text-xs text-gray-700">{l.summary}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
