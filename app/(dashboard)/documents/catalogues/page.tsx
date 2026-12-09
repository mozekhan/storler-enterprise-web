'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import { StoreFilterSelect } from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import { formatCurrency } from '@/lib/format';
import {
  BookOpen,
  Plus,
  FileDown,
  Share2,
  Copy,
  Archive,
  Crown,
  Eye,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

const TEMPLATES = [
  { code: 'CLASSIC', name: 'Classic Executive', desc: '2-column product cards with SKU & category groups' },
  { code: 'PREMIUM', name: 'Premium Showcase', desc: 'Editorial brand banner & rich visual spacing' },
  { code: 'WHOLESALE_PRICE_LIST', name: 'Wholesale Price List', desc: 'Dense B2B table with stock & unit specs' },
  { code: 'RETAIL', name: 'Retail Lookbook', desc: '3-column storefront grid with price badges' },
];

export default function CataloguesPage() {
  const { activeBusiness } = useBusiness();
  const { stores, activeStoreId } = useStore();
  const { hasFeature, loading: subLoading } = useSubscription();
  const hasCatFeature = hasFeature('productCatalogue');
  const [entitled, setEntitled] = useState<boolean | null>(null);
  const [catalogues, setCatalogues] = useState<any[]>([]);
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [previewItems, setPreviewItems] = useState<any[]>([]);
  const [storeFilter, setStoreFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [sharedUrl, setSharedUrl] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    subtitle: '',
    storeId: '',
    template: 'CLASSIC',
    category: '',
    brand: '',
    priceMin: '',
    priceMax: '',
    skuSearch: '',
    inStockOnly: false,
    showPrices: true,
    showSku: true,
    showStockQty: true,
    showDescription: true,
    preferEnhancedImages: true,
  });

  const currency = activeBusiness?.currency || 'NGN';

  const load = useCallback(async () => {
    if (subLoading) return;
    setEntitled(hasCatFeature);
    if (!hasCatFeature) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [res, tplRes] = await Promise.all([
        api.get('/v1/catalogues', {
          params: {
            page,
            limit: 15,
            ...(storeFilter && storeFilter !== 'all' ? { storeId: storeFilter } : {}),
          },
        }),
        api.get('/v1/document-design/templates', { params: { documentType: 'CATALOGUE' } }).catch(() => ({ data: { data: { all: [] } } })),
      ]);
      setCatalogues(res.data.data || []);
      const pg = res.data.pagination || res.data.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 15 });
      const allTpls = tplRes.data.data?.all || [];
      setAvailableTemplates(allTpls);
      const defTpl = allTpls.find((t: any) => t.isDefault) || allTpls[0];
      if (defTpl) {
        setForm((f) => ({ ...f, template: f.template === 'CLASSIC' ? (defTpl._id || defTpl.code) : f.template }));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load catalogues');
    } finally {
      setLoading(false);
    }
  }, [subLoading, hasCatFeature, storeFilter, page]);

  useEffect(() => {
    setPage(1);
  }, [storeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function runPreview() {
    setNotice('');
    try {
      const res = await api.post('/v1/catalogues/preview', {
        filters: {
          storeId: form.storeId || undefined,
          category: form.category || undefined,
          brand: form.brand || undefined,
          priceMin: form.priceMin || undefined,
          priceMax: form.priceMax || undefined,
          skuSearch: form.skuSearch || undefined,
          inStockOnly: form.inStockOnly,
        },
        options: {
          preferEnhancedImages: form.preferEnhancedImages,
        },
      });
      setPreviewItems(res.data.data?.items || []);
      setNotice(`Preview matched ${res.data.data?.itemCount || 0} products across ${(res.data.data?.categories || []).length} categories.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Preview failed');
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/v1/catalogues', {
        title: form.title,
        subtitle: form.subtitle,
        storeId: form.storeId || (storeFilter !== 'all' ? storeFilter : activeStoreId) || undefined,
        template: form.template,
        selectedTemplateId: form.template,
        generateImmediately: true,
        filters: {
          storeId: form.storeId || (storeFilter !== 'all' ? storeFilter : activeStoreId) || undefined,
          category: form.category || undefined,
          brand: form.brand || undefined,
          priceMin: form.priceMin ? Number(form.priceMin) : undefined,
          priceMax: form.priceMax ? Number(form.priceMax) : undefined,
          skuSearch: form.skuSearch || undefined,
          inStockOnly: form.inStockOnly,
        },
        options: {
          showPrices: form.showPrices,
          showSku: form.showSku,
          showStockQty: form.showStockQty,
          showDescription: form.showDescription,
          preferEnhancedImages: form.preferEnhancedImages,
        },
      });
      setCreating(false);
      setPreviewItems([]);
      setForm((f) => ({ ...f, title: '', subtitle: '' }));
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create catalogue');
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf(cat: any) {
    setExportingId(cat._id);
    setError('');
    try {
      const res = await api.get(`/v1/catalogues/${cat._id}/pdf`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cat.catalogueNumber || 'catalogue'}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'PDF export failed');
    } finally {
      setExportingId(null);
    }
  }

  async function handleShare(cat: any) {
    try {
      const res = await api.post(`/v1/catalogues/${cat._id}/share`);
      const token = res.data.data?.shareToken;
      const publicUrl = `${window.location.origin}/c/${token}`;
      await navigator.clipboard?.writeText(publicUrl).catch(() => {});
      setSharedUrl(publicUrl);
      setNotice(`Public catalogue share link copied: ${publicUrl}`);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to share catalogue');
    }
  }

  if (entitled === false) {
    return (
      <div className="card p-8 max-w-2xl mx-auto text-center space-y-4">
        <Crown className="mx-auto text-amber-500" size={40} />
        <h1 className="text-xl font-bold text-gray-900">Product Catalogue Generator (Enterprise)</h1>
        <p className="text-sm text-gray-600">
          Generate branded multi-page PDF product catalogues featuring your AI Product Studio images across 4 executive layouts. Upgrade to Storler Enterprise to unlock this module.
        </p>
        <Link href="/subscription" className="btn-primary inline-flex">
          Upgrade to Enterprise
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Catalogue Generator</h1>
          <p className="text-sm text-gray-500 mt-1">Build and export branded PDF product catalogues with AI Studio images</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} />
          <Link href="/documents/studio?type=CATALOGUE" className="btn-secondary text-sm">
            <Sparkles size={15} /> Open Design Studio
          </Link>
          <button
            onClick={() => {
              if (!creating && !form.storeId && activeStoreId) {
                setForm((f) => ({ ...f, storeId: activeStoreId }));
              }
              setCreating(!creating);
            }}
            className="btn-primary text-sm"
          >
            <Plus size={16} /> New Catalogue
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-800 flex flex-wrap items-center justify-between gap-2">
          <span className="break-all">{notice}</span>
          {sharedUrl && (
            <a
              href={sharedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-emerald-700 transition shrink-0"
            >
              <ExternalLink size={13} /> Open Catalogue Link
            </a>
          )}
        </div>
      )}
      {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}

      {creating && (
        <div className="card p-6 space-y-5">
          <h2 className="font-bold text-gray-900 text-lg">Create Product Catalogue</h2>
          <form onSubmit={handleCreate} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div><label className="label">Catalogue Title *</label><input className="input" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. 2026 Wholesale & Retail Catalogue" /></div>
              <div><label className="label">Subtitle / Tagline</label><input className="input" value={form.subtitle} onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))} placeholder="Optional seasonal subtitle" /></div>
              <div>
                <label className="label">Attach to Store / Branch</label>
                <select
                  className="input"
                  value={form.storeId}
                  onChange={(e) => setForm((f) => ({ ...f, storeId: e.target.value }))}
                >
                  <option value="">All Stores (Business-wide)</option>
                  {stores.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}{s.code ? ` (${s.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">Layout Template ({availableTemplates.length || TEMPLATES.length} available)</label>
                <Link href="/documents/studio?type=CATALOGUE" className="text-xs text-primary font-semibold hover:underline">
                  Customise or Generate with AI →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {(availableTemplates.length > 0 ? availableTemplates : TEMPLATES).map((t: any) => {
                  const tid = t._id || t.code;
                  const pColor = t.designConfiguration?.colors?.primary || '#5145CD';
                  const sColor = t.designConfiguration?.colors?.accent || '#10B981';
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, template: tid }))}
                      className={`p-3 rounded-xl border text-left transition ${
                        form.template === tid ? 'border-primary bg-indigo-50/70 ring-1 ring-primary' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: pColor }} />
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: sColor }} />
                        {t.isDefault && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold ml-auto">Default</span>}
                      </div>
                      <div className="font-semibold text-xs text-gray-900 truncate">{t.name}</div>
                      <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{t.description || t.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div><label className="label">Category</label><input className="input" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="All" /></div>
              <div><label className="label">Brand</label><input className="input" value={form.brand} onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))} placeholder="All" /></div>
              <div><label className="label">Min Price</label><input className="input" type="number" value={form.priceMin} onChange={(e) => setForm((f) => ({ ...f, priceMin: e.target.value }))} /></div>
              <div><label className="label">Max Price</label><input className="input" type="number" value={form.priceMax} onChange={(e) => setForm((f) => ({ ...f, priceMax: e.target.value }))} /></div>
              <div><label className="label">Search SKU/Name</label><input className="input" value={form.skuSearch} onChange={(e) => setForm((f) => ({ ...f, skuSearch: e.target.value }))} /></div>
            </div>

            <div className="flex flex-wrap gap-5 text-sm">
              {[
                ['inStockOnly', 'In-Stock Only'],
                ['showPrices', 'Show Prices'],
                ['showSku', 'Show SKUs'],
                ['showStockQty', 'Show Stock Qty'],
                ['preferEnhancedImages', 'Prefer AI Studio Photos'],
              ].map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(form as any)[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={runPreview} className="btn-ghost border border-gray-300 text-sm">
                <Eye size={15} /> Preview Matching Products
              </button>
              <button type="submit" disabled={saving} className="btn-primary text-sm">
                {saving ? 'Generating Snapshot…' : 'Generate & Save Catalogue'}
              </button>
              <button type="button" onClick={() => setCreating(false)} className="btn-ghost text-sm">Cancel</button>
            </div>
          </form>

          {previewItems.length > 0 && (
            <div className="border-t border-gray-200 pt-4">
              <div className="text-xs font-bold text-gray-600 uppercase mb-2">Matched Products ({previewItems.length})</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-64 overflow-y-auto">
                {previewItems.slice(0, 12).map((item) => (
                  <div key={item.productId} className="border border-gray-200 rounded-lg p-2.5 flex items-center gap-2.5">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-10 h-10 object-contain rounded bg-gray-50" />
                    ) : (
                      <div className="w-10 h-10 rounded bg-gray-100" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] text-primary font-bold">{formatCurrency(item.unitPrice, currency)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Catalogue #', 'Title', 'Template', 'Products', 'Exports', 'Actions'].map((h) => (
                <th key={h} className="table-header">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading catalogues…</td></tr>
            ) : catalogues.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                <BookOpen size={36} className="mx-auto mb-2 opacity-30" />
                No catalogues created yet. Click &ldquo;New Catalogue&rdquo; to generate one.
              </td></tr>
            ) : (
              catalogues.map((c) => (
                <tr key={c._id} className="hover:bg-gray-50">
                  <td className="table-cell font-mono text-xs text-primary font-semibold">{c.catalogueNumber}</td>
                  <td className="table-cell">
                    <div className="font-semibold text-gray-900">{c.title}</div>
                    {c.subtitle && <div className="text-xs text-gray-500">{c.subtitle}</div>}
                    {(c.storeId?.name || c.storeSnapshot?.name) && (
                      <div className="text-[11px] font-medium text-indigo-600 mt-0.5">
                        Branch: {c.storeId?.name || c.storeSnapshot?.name}
                      </div>
                    )}
                  </td>
                  <td className="table-cell text-xs">{c.template?.replace(/_/g, ' ')}</td>
                  <td className="table-cell">{c.itemCount} items ({c.categoryCount} cats)</td>
                  <td className="table-cell">{c.pdfExportCount || 0}</td>
                  <td className="table-cell whitespace-nowrap">
                    <ActionButtonGroup className="justify-start">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdf(c)}
                        disabled={exportingId === c._id}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[10px] bg-primary text-white text-xs font-semibold transition-all duration-150 shrink-0 whitespace-nowrap disabled:opacity-50"
                      >
                        <FileDown size={16} /> {exportingId === c._id ? 'Generating…' : 'PDF'}
                      </button>
                      <ActionButton
                        variant="neutral"
                        onClick={() => handleShare(c)}
                        title="Copy Public Link"
                      >
                        <Share2 size={18} />
                      </ActionButton>
                      <ActionButton
                        variant="edit"
                        onClick={async () => {
                          await api.post(`/v1/catalogues/${c._id}/duplicate`);
                          load();
                        }}
                        title="Duplicate Catalogue"
                      >
                        <Copy size={18} />
                      </ActionButton>
                      <ActionButton
                        variant="delete"
                        onClick={async () => {
                          await api.post(`/v1/catalogues/${c._id}/archive`);
                          load();
                        }}
                        title="Archive Catalogue"
                      >
                        <Archive size={18} />
                      </ActionButton>
                    </ActionButtonGroup>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination
          page={page}
          totalPages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
