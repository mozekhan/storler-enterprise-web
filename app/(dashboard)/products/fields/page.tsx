'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2, Edit2, Lock, Package, DollarSign, Save, X } from 'lucide-react';
import api from '@/lib/api';

interface FieldDef {
  key: string;
  label: string;
  type: string;
  required: boolean;
  visible: boolean;
  order: number;
  options?: string[];
  description?: string;
  isSystem?: boolean;
}

const PRODUCT_FIELD_TYPES = [
  { value: 'text', label: 'Short Text (e.g. Brand, Material)' },
  { value: 'longtext', label: 'Long Text (e.g. Usage Instructions)' },
  { value: 'number', label: 'Whole Number (e.g. Pack Count)' },
  { value: 'decimal', label: 'Decimal Number (e.g. Weight in kg)' },
  { value: 'currency', label: 'Currency Amount' },
  { value: 'date', label: 'Date (e.g. Expiry Date)' },
  { value: 'select', label: 'Single-Select Dropdown (e.g. Size)' },
  { value: 'multiselect', label: 'Multi-Select Dropdown (e.g. Colors)' },
  { value: 'boolean', label: 'Yes / No Toggle (e.g. Perishable)' },
  { value: 'url', label: 'Web URL (e.g. Spec Sheet Link)' },
  { value: 'barcode', label: 'Barcode / Serial' },
];

const PRICING_FIELD_TYPES = [
  { value: 'currency', label: 'Currency Amount (e.g. Wholesale Price)' },
  { value: 'decimal', label: 'Decimal / Percentage (e.g. Max Discount %)' },
  { value: 'number', label: 'Whole Number (e.g. Min Wholesale Qty)' },
  { value: 'text', label: 'Text Note (e.g. Pricing Tier Rule)' },
];

export default function ProductCustomFieldsPage() {
  const [entity, setEntity] = useState<'product' | 'pricing'>('product');
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    key: '',
    label: '',
    type: 'text',
    required: false,
    visible: true,
    optionsText: '',
    description: '',
    isSystem: false,
  });

  const isPricing = entity === 'pricing';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/product-field-config/${entity}`);
      setFields(res.data?.data?.fields || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load field configuration');
      setFields([]);
    } finally {
      setLoading(false);
    }
  }, [entity]);

  useEffect(() => {
    load();
    setShowForm(false);
    setEditingKey(null);
  }, [load]);

  const openCreate = () => {
    setEditingKey(null);
    setForm({
      key: '',
      label: '',
      type: isPricing ? 'currency' : 'text',
      required: false,
      visible: true,
      optionsText: '',
      description: '',
      isSystem: false,
    });
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const openEdit = (f: FieldDef) => {
    setEditingKey(f.key);
    setForm({
      key: f.key,
      label: f.label,
      type: f.type,
      required: Boolean(f.required),
      visible: f.visible !== false,
      optionsText: (f.options || []).join(', '),
      description: f.description || '',
      isSystem: Boolean(f.isSystem),
    });
    setShowForm(true);
    setError('');
    setNotice('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!form.label.trim()) {
      setError('Field label is required.');
      return;
    }

    const finalKey = editingKey
      ? editingKey
      : form.key.trim() ||
        form.label
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/[^a-z0-9_]/g, '');

    if (!/^[a-z][a-z0-9_]*$/.test(finalKey)) {
      setError('Internal field key must start with a letter and contain only lowercase letters, numbers, and underscores.');
      return;
    }

    if (!editingKey && fields.some((f) => f.key === finalKey)) {
      setError(`A field with key "${finalKey}" already exists.`);
      return;
    }

    const options = ['select', 'multiselect'].includes(form.type)
      ? form.optionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (['select', 'multiselect'].includes(form.type) && options.length === 0) {
      setError('Dropdown fields require at least one comma-separated option.');
      return;
    }

    const newField: FieldDef = {
      key: finalKey,
      label: form.label.trim(),
      type: form.type,
      required: form.required,
      visible: form.visible,
      order: editingKey
        ? fields.find((f) => f.key === editingKey)?.order ?? fields.length
        : fields.length + 1,
      options,
      description: form.description.trim(),
      isSystem: form.isSystem,
    };

    const updated = editingKey
      ? fields.map((f) => (f.key === editingKey ? newField : f))
      : [...fields, newField];

    setSaving(true);
    try {
      await api.put(`/product-field-config/${entity}`, { fields: updated });
      setNotice(editingKey ? 'Field updated successfully.' : 'Custom field added successfully.');
      setShowForm(false);
      setEditingKey(null);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save custom field');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (field: FieldDef) => {
    if (field.isSystem) return;
    if (!confirm(`Delete custom field "${field.label}"? Existing product values will be safely archived.`)) return;
    setSaving(true);
    setError('');
    try {
      const updated = fields.filter((f) => f.key !== field.key);
      await api.put(`/product-field-config/${entity}`, { fields: updated });
      setNotice(`Removed field "${field.label}".`);
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete field');
    } finally {
      setSaving(false);
    }
  };

  const typesList = isPricing ? PRICING_FIELD_TYPES : PRODUCT_FIELD_TYPES;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary mb-2"
          >
            <ArrowLeft size={14} /> Back to Products
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Product & Pricing Custom Fields</h1>
          <p className="text-sm text-gray-500 mt-1">
            Define extra product attributes (e.g. Brand, Size, Expiry Date) and custom price tiers (e.g. Wholesale, Distributor).
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary text-sm">
          <Plus size={16} /> Add {isPricing ? 'Pricing' : 'Product'} Field
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setEntity('product')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            entity === 'product'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Package size={16} /> Product Fields
        </button>
        <button
          type="button"
          onClick={() => setEntity('pricing')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
            entity === 'pricing'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <DollarSign size={16} /> Pricing Fields
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {/* Add / Edit Field Form */}
      {showForm && (
        <form onSubmit={handleSave} className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900">
              {editingKey ? `Edit Field (${editingKey})` : `New ${isPricing ? 'Pricing' : 'Product'} Field`}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded hover:bg-gray-100">
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Field Label *</label>
              <input
                className="input"
                required
                value={form.label}
                onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                placeholder={
                  isPricing
                    ? 'Name shown on pricing form (e.g. Wholesale Price, Distributor Rate)'
                    : 'Name shown on product form (e.g. Brand, Size, Batch Number, Expiry Date)'
                }
              />
            </div>

            <div>
              <label className="label">Internal Field Key</label>
              <input
                className="input font-mono text-xs"
                disabled={Boolean(editingKey)}
                value={form.key}
                onChange={(e) => setForm((f) => ({ ...f, key: e.target.value.toLowerCase() }))}
                placeholder={
                  isPricing
                    ? 'Auto-generated from label if blank (e.g. wholesale_price)'
                    : 'Auto-generated from label if blank (e.g. batch_number)'
                }
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Lowercase letters, numbers, and underscores only. Used to store values.
              </p>
            </div>

            <div>
              <label className="label">Data Type *</label>
              <select
                className="input"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {typesList.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Helper Placeholder / Description</label>
              <input
                className="input"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder={
                  isPricing
                    ? 'Explain when staff should use this price (e.g. Price for 10+ cartons)'
                    : 'Explain what staff should enter here (e.g. Manufacturer batch code on box)'
                }
              />
            </div>

            {['select', 'multiselect'].includes(form.type) && (
              <div className="md:col-span-2">
                <label className="label">Dropdown Options (comma-separated) *</label>
                <input
                  className="input"
                  required
                  value={form.optionsText}
                  onChange={(e) => setForm((f) => ({ ...f, optionsText: e.target.value }))}
                  placeholder="Enter selectable options separated by commas (e.g. Small, Medium, Large, XL)"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.required}
                onChange={(e) => setForm((f) => ({ ...f, required: e.target.checked }))}
              />
              <span>Required (must be filled when creating a product)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) => setForm((f) => ({ ...f, visible: e.target.checked }))}
              />
              <span>Visible in product forms</span>
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={saving} className="btn-primary text-sm">
              <Save size={15} /> {saving ? 'Saving…' : editingKey ? 'Save Changes' : 'Add Field'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost text-sm">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Fields List */}
      <div className="card divide-y divide-gray-100">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading field configuration…</div>
        ) : fields.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No {isPricing ? 'pricing' : 'product'} fields configured yet. Click &ldquo;Add Field&rdquo; to create one.
          </div>
        ) : (
          fields.map((f) => (
            <div key={f.key} className="p-4 flex items-center justify-between gap-4 hover:bg-gray-50/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">{f.label}</span>
                  {f.isSystem && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      <Lock size={10} /> System
                    </span>
                  )}
                  {f.required && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Required
                    </span>
                  )}
                  {f.visible === false && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  <span className="font-mono">{f.key}</span> · {f.type}
                  {f.description ? ` · ${f.description}` : ''}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  className="p-2 rounded-lg hover:bg-indigo-50 text-indigo-600"
                  title="Edit field"
                >
                  <Edit2 size={15} />
                </button>
                {!f.isSystem && (
                  <button
                    type="button"
                    onClick={() => handleDelete(f)}
                    disabled={saving}
                    className="p-2 rounded-lg hover:bg-red-50 text-red-500"
                    title="Delete field"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
