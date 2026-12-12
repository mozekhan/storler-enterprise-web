'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  Tags,
  FileSignature,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function CustomersPricingPage() {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';
  const [tab, setTab] = useState<'customers' | 'groups' | 'agreements'>('customers');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [priceLists, setPriceLists] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [agreements, setAgreements] = useState<any[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Forms
  const [showCustForm, setShowCustForm] = useState(false);
  const [editingCust, setEditingCust] = useState<any>(null);
  const [custForm, setCustForm] = useState({
    name: '',
    phone: '',
    email: '',
    customerGroupId: '',
    assignedPriceListId: '',
    defaultDiscountPercent: '0',
    creditLimit: '0',
  });

  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    defaultPriceListId: '',
    defaultDiscountPercent: '0',
  });

  const [showAgForm, setShowAgForm] = useState(false);
  const [agForm, setAgForm] = useState({
    customerId: '',
    customerGroupId: '',
    scopeType: 'PRODUCT',
    productId: '',
    agreementType: 'FIXED_PRICE',
    value: '',
    priceListId: '',
    minQuantity: '1',
    startDate: '',
    endDate: '',
    contractReference: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, gRes, plRes, pRes, aRes] = await Promise.all([
        api.get('/customers', { params: { search: search || undefined, limit: 100 }, noCache: true } as any),
        api.get('/pricing/customer-groups', { noCache: true } as any),
        api.get('/pricing/price-lists', { noCache: true } as any),
        api.get('/products', { params: { limit: 100 }, noCache: true } as any),
        api.get('/pricing/customer-agreements', { noCache: true } as any),
      ]);
      setCustomers(cRes.data.data?.customers || []);
      setGroups(gRes.data.data?.customerGroups || []);
      setPriceLists(plRes.data.data?.priceLists || []);
      setProducts(pRes.data.data?.products || pRes.data.data || []);
      setAgreements(aRes.data.data?.agreements || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load customer pricing data');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...custForm,
        customerGroupId: custForm.customerGroupId || null,
        assignedPriceListId: custForm.assignedPriceListId || null,
        defaultDiscountPercent: Number(custForm.defaultDiscountPercent || 0),
        creditLimit: Number(custForm.creditLimit || 0),
      };
      if (editingCust) {
        await api.patch(`/customers/${editingCust._id}`, payload);
        setNotice(`Updated customer "${custForm.name}".`);
      } else {
        await api.post('/customers', payload);
        setNotice(`Created customer "${custForm.name}".`);
      }
      setShowCustForm(false);
      setEditingCust(null);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save customer');
    }
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/pricing/customer-groups', {
        ...groupForm,
        defaultPriceListId: groupForm.defaultPriceListId || null,
        defaultDiscountPercent: Number(groupForm.defaultDiscountPercent || 0),
      });
      setNotice(`Created customer group "${groupForm.name}".`);
      setShowGroupForm(false);
      setGroupForm({ name: '', description: '', defaultPriceListId: '', defaultDiscountPercent: '0' });
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create customer group');
    }
  };

  const handleSaveAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/pricing/customer-agreements', {
        customerId: agForm.customerId || null,
        customerGroupId: agForm.customerGroupId || null,
        scopeType: agForm.scopeType,
        productId: agForm.scopeType === 'PRODUCT' ? agForm.productId || null : null,
        agreementType: agForm.agreementType,
        value: Number(agForm.value || 0),
        priceListId: agForm.agreementType === 'PRICE_LIST' ? agForm.priceListId || null : null,
        minQuantity: Number(agForm.minQuantity || 1),
        startDate: agForm.startDate || null,
        endDate: agForm.endDate || null,
        contractReference: agForm.contractReference,
      });
      setNotice('Customer price agreement created.');
      setShowAgForm(false);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create agreement');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers & Contract Pricing</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage customers, customer groups, assigned price lists, and contract pricing agreements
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

      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {[
          { key: 'customers', label: 'Customers', icon: Users, count: customers.length },
          { key: 'groups', label: 'Customer Groups', icon: Tags, count: groups.length },
          { key: 'agreements', label: 'Price Agreements', icon: FileSignature, count: agreements.length },
        ].map((t: any) => {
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
              <Icon size={16} /> {t.label} ({t.count})
            </button>
          );
        })}
      </div>

      {/* CUSTOMERS TAB */}
      {tab === 'customers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className="input pl-9"
                placeholder="Search customers by name, phone, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              onClick={() => {
                setEditingCust(null);
                setCustForm({
                  name: '',
                  phone: '',
                  email: '',
                  customerGroupId: '',
                  assignedPriceListId: '',
                  defaultDiscountPercent: '0',
                  creditLimit: '0',
                });
                setShowCustForm(true);
              }}
              className="btn-primary text-sm"
            >
              <Plus size={16} /> Add Customer
            </button>
          </div>

          {showCustForm && (
            <form onSubmit={handleSaveCustomer} className="card p-5 space-y-4 border-indigo-200">
              <h3 className="font-bold text-gray-900">{editingCust ? 'Edit Customer' : 'New Customer'}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="label">Full Name *</label>
                  <input className="input" required value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input" value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} />
                </div>
                <div>
                  <label className="label">Customer Group</label>
                  <select className="input" value={custForm.customerGroupId} onChange={(e) => setCustForm({ ...custForm, customerGroupId: e.target.value })}>
                    <option value="">None</option>
                    {groups.map((g) => (
                      <option key={g._id} value={g._id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Assigned Price List</label>
                  <select className="input" value={custForm.assignedPriceListId} onChange={(e) => setCustForm({ ...custForm, assignedPriceListId: e.target.value })}>
                    <option value="">Inherit Group / Business Default</option>
                    {priceLists.map((pl) => (
                      <option key={pl._id} value={pl._id}>{pl.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Default Discount (%)</label>
                  <input type="number" min={0} max={100} className="input" value={custForm.defaultDiscountPercent} onChange={(e) => setCustForm({ ...custForm, defaultDiscountPercent: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCustForm(false)} className="btn-ghost text-sm">Cancel</button>
                <button type="submit" className="btn-primary text-sm">Save Customer</button>
              </div>
            </form>
          )}

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Customer</th>
                    <th className="table-header">Group</th>
                    <th className="table-header">Assigned Price List</th>
                    <th className="table-header">Discount</th>
                    <th className="table-header">Total Spent</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
                  ) : customers.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No customers found</td></tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c._id} className="hover:bg-gray-50">
                        <td className="table-cell">
                          <div className="font-semibold text-gray-900">{c.name}</div>
                          <div className="text-xs text-gray-500">{c.phone || c.email || '—'}</div>
                        </td>
                        <td className="table-cell">
                          <span className="badge bg-indigo-50 text-indigo-700">
                            {c.customerGroupId?.name || c.customerGroup || 'RETAIL'}
                          </span>
                        </td>
                        <td className="table-cell text-xs font-medium text-gray-700">
                          {c.assignedPriceListId?.name || 'Inherit'}
                        </td>
                        <td className="table-cell">{c.defaultDiscountPercent ? `${c.defaultDiscountPercent}%` : '—'}</td>
                        <td className="table-cell font-semibold">{formatCurrency(c.totalSpent || 0, currency)}</td>
                        <td className="table-cell text-right whitespace-nowrap">
                          <ActionButtonGroup>
                            <ActionButton
                              variant="edit"
                              title="Edit Customer Pricing"
                              onClick={() => {
                                setEditingCust(c);
                                setCustForm({
                                  name: c.name || '',
                                  phone: c.phone || '',
                                  email: c.email || '',
                                  customerGroupId: c.customerGroupId?._id || c.customerGroupId || '',
                                  assignedPriceListId: c.assignedPriceListId?._id || c.assignedPriceListId || '',
                                  defaultDiscountPercent: String(c.defaultDiscountPercent ?? 0),
                                  creditLimit: String(c.creditLimit ?? 0),
                                });
                                setShowCustForm(true);
                              }}
                            >
                              <Edit3 size={18} />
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

      {/* GROUPS TAB */}
      {tab === 'groups' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowGroupForm(true)} className="btn-primary text-sm">
              <Plus size={16} /> New Customer Group
            </button>
          </div>
          {showGroupForm && (
            <form onSubmit={handleSaveGroup} className="card p-5 space-y-4 border-indigo-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="label">Group Name *</label>
                  <input className="input" required placeholder="e.g. Distributors" value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Default Price List</label>
                  <select className="input" value={groupForm.defaultPriceListId} onChange={(e) => setGroupForm({ ...groupForm, defaultPriceListId: e.target.value })}>
                    <option value="">None</option>
                    {priceLists.map((pl) => <option key={pl._id} value={pl._id}>{pl.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Default Discount (%)</label>
                  <input type="number" min={0} max={100} className="input" value={groupForm.defaultDiscountPercent} onChange={(e) => setGroupForm({ ...groupForm, defaultDiscountPercent: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowGroupForm(false)} className="btn-ghost text-sm">Cancel</button>
                <button type="submit" className="btn-primary text-sm">Create Group</button>
              </div>
            </form>
          )}
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-header">Group Name</th>
                  <th className="table-header">Code</th>
                  <th className="table-header">Default Price List</th>
                  <th className="table-header">Group Discount</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {groups.map((g) => (
                  <tr key={g._id}>
                    <td className="table-cell font-semibold text-gray-900">{g.name}</td>
                    <td className="table-cell font-mono text-xs">{g.code}</td>
                    <td className="table-cell">{g.defaultPriceListId?.name || '—'}</td>
                    <td className="table-cell">{g.defaultDiscountPercent || 0}%</td>
                    <td className="table-cell text-right">
                      <ActionButton
                        variant="delete"
                        title="Delete Group"
                        onClick={async () => {
                          if (!confirm(`Delete group "${g.name}"?`)) return;
                          await api.delete(`/pricing/customer-groups/${g._id}`);
                          load();
                        }}
                      >
                        <Trash2 size={18} />
                      </ActionButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AGREEMENTS TAB */}
      {tab === 'agreements' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowAgForm(true)} className="btn-primary text-sm">
              <Plus size={16} /> New Price Agreement
            </button>
          </div>
          {showAgForm && (
            <form onSubmit={handleSaveAgreement} className="card p-5 space-y-4 border-indigo-200">
              <h3 className="font-bold text-gray-900">Create Customer / Contract Price Agreement</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="label">Customer</label>
                  <select className="input" value={agForm.customerId} onChange={(e) => setAgForm({ ...agForm, customerId: e.target.value })}>
                    <option value="">Select Customer (or use Group)</option>
                    {customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Or Customer Group</label>
                  <select className="input" value={agForm.customerGroupId} onChange={(e) => setAgForm({ ...agForm, customerGroupId: e.target.value })}>
                    <option value="">Select Group</option>
                    {groups.map((g) => <option key={g._id} value={g._id}>{g.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Product</label>
                  <select className="input" value={agForm.productId} onChange={(e) => setAgForm({ ...agForm, productId: e.target.value })}>
                    <option value="">All Products</option>
                    {products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Agreement Type</label>
                  <select className="input" value={agForm.agreementType} onChange={(e) => setAgForm({ ...agForm, agreementType: e.target.value })}>
                    <option value="FIXED_PRICE">Fixed Contract Price</option>
                    <option value="PERCENT_DISCOUNT">Percentage Discount</option>
                    <option value="FIXED_DISCOUNT">Fixed Discount Amount</option>
                    <option value="PRICE_LIST">Assigned Price List</option>
                  </select>
                </div>
                <div>
                  <label className="label">Value ({agForm.agreementType === 'PERCENT_DISCOUNT' ? '%' : currency})</label>
                  <input type="number" step="0.01" className="input" value={agForm.value} onChange={(e) => setAgForm({ ...agForm, value: e.target.value })} />
                </div>
                <div>
                  <label className="label">Min Quantity</label>
                  <input type="number" min={1} className="input" value={agForm.minQuantity} onChange={(e) => setAgForm({ ...agForm, minQuantity: e.target.value })} />
                </div>
                <div>
                  <label className="label">Start Date</label>
                  <input type="date" className="input" value={agForm.startDate} onChange={(e) => setAgForm({ ...agForm, startDate: e.target.value })} />
                </div>
                <div>
                  <label className="label">Expiry Date</label>
                  <input type="date" className="input" value={agForm.endDate} onChange={(e) => setAgForm({ ...agForm, endDate: e.target.value })} />
                </div>
                <div>
                  <label className="label">Contract Ref</label>
                  <input className="input" placeholder="e.g. CTR-2026-01" value={agForm.contractReference} onChange={(e) => setAgForm({ ...agForm, contractReference: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAgForm(false)} className="btn-ghost text-sm">Cancel</button>
                <button type="submit" className="btn-primary text-sm">Save Agreement</button>
              </div>
            </form>
          )}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="table-header">Customer / Group</th>
                    <th className="table-header">Product / Scope</th>
                    <th className="table-header">Agreement</th>
                    <th className="table-header">Min Qty</th>
                    <th className="table-header">Validity</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {agreements.map((ag) => (
                    <tr key={ag._id}>
                      <td className="table-cell font-medium text-gray-900">
                        {ag.customerId?.name || ag.customerGroupId?.name || '—'}
                      </td>
                      <td className="table-cell">{ag.productId?.name || ag.scopeType}</td>
                      <td className="table-cell font-semibold text-indigo-700">
                        {ag.agreementType === 'PERCENT_DISCOUNT'
                          ? `${ag.value}% off`
                          : ag.agreementType === 'PRICE_LIST'
                          ? ag.priceListId?.name || 'Price List'
                          : formatCurrency(ag.value, currency)}
                      </td>
                      <td className="table-cell">{ag.minQuantity || 1}</td>
                      <td className="table-cell text-xs text-gray-500">
                        {ag.startDate ? formatDate(ag.startDate) : 'Now'} → {ag.endDate ? formatDate(ag.endDate) : 'No expiry'}
                      </td>
                      <td className="table-cell text-right">
                        <ActionButton
                          variant="delete"
                          title="Delete Agreement"
                          onClick={async () => {
                            if (!confirm('Delete this price agreement?')) return;
                            await api.delete(`/pricing/customer-agreements/${ag._id}`);
                            load();
                          }}
                        >
                          <Trash2 size={18} />
                        </ActionButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
