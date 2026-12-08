'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';
import { formatCurrency } from '@/lib/format';
import {
  BookOpen,
  Building2,
  Download,
  Printer,
  MapPin,
  Phone,
  Mail,
  Globe,
  AlertCircle,
  Search,
  Package,
  Store,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function PublicCataloguePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || '';

  const [catalogue, setCatalogue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    setError('');
    axios
      .get(`${API_BASE}/public/catalogues/${encodeURIComponent(token)}?format=json`, {
        headers: { Accept: 'application/json' },
      })
      .then((res) => setCatalogue(res.data?.data || null))
      .catch((err) => {
        setError(
          err?.response?.data?.message ||
            'This product catalogue link is invalid or no longer available.',
        );
      })
      .finally(() => setLoading(false));
  }, [token]);

  const items: any[] = Array.isArray(catalogue?.itemsSnapshot) ? catalogue.itemsSnapshot : [];

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => set.add(it.category || 'General'));
    return ['ALL', ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const cat = it.category || 'General';
      if (activeCategory !== 'ALL' && cat !== activeCategory) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(it.name || '').toLowerCase().includes(q) ||
          String(it.sku || '').toLowerCase().includes(q) ||
          String(it.description || '').toLowerCase().includes(q) ||
          String(cat).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, activeCategory, search]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F5FA] flex flex-col items-center justify-center gap-3 p-6">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#5145CD] border-t-transparent" />
        <p className="text-sm font-medium text-slate-500">Loading product catalogue…</p>
      </div>
    );
  }

  if (error || !catalogue) {
    return (
      <div className="min-h-screen bg-[#F4F5FA] flex items-center justify-center p-6">
        <div className="card max-w-md w-full p-8 text-center space-y-3">
          <AlertCircle size={44} className="mx-auto text-rose-500" />
          <h1 className="text-lg font-bold text-slate-900">Catalogue Unavailable</h1>
          <p className="text-sm text-slate-500">{error || 'Catalogue not found.'}</p>
        </div>
      </div>
    );
  }

  const biz = catalogue.brandingSnapshot || catalogue.businessProfileSnapshot || {};
  const store =
    catalogue.storeSnapshot ||
    (biz.branchName
      ? {
          name: biz.branchName,
          code: biz.branchCode,
          address: biz.branchAddress,
          phone: biz.branchPhone,
          email: biz.branchEmail,
        }
      : null);
  const currency = catalogue.currency || biz.currency || 'NGN';
  const brandColor = catalogue.brandColor || biz.brandColor || '#5145CD';
  const showPrices = catalogue.options?.showPrices !== false;
  const showSku = catalogue.options?.showSku !== false;
  const showStockQty = Boolean(catalogue.options?.showStockQty);
  const pdfUrl = `/api/public/catalogues/${encodeURIComponent(token)}/pdf`;

  return (
    <div className="min-h-screen bg-[#F4F5FA] py-6 px-4 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-xs">
            <BookOpen size={13} className="text-[#5145CD]" />
            {catalogue.catalogueNumber} · {items.length} Products
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <a href={pdfUrl} download className="btn-info text-xs">
              <Download size={14} /> Download PDF
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary text-xs"
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>

        {/* Branded Header Card */}
        <div className="card overflow-hidden">
          <div className="h-2 w-full" style={{ backgroundColor: brandColor }} />
          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex items-start gap-4">
              {biz.logoUrl ? (
                <img
                  src={biz.logoUrl}
                  alt={biz.name || 'Business Logo'}
                  className="h-16 w-16 rounded-2xl object-contain border border-slate-200 bg-white p-1.5 shrink-0"
                />
              ) : (
                <div
                  className="h-16 w-16 rounded-2xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: brandColor }}
                >
                  <Building2 size={28} />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">{catalogue.title}</h1>
                {catalogue.subtitle && (
                  <p className="text-sm text-slate-500 mt-0.5">{catalogue.subtitle}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="font-bold text-slate-800">{biz.name}</span>
                  {store?.name && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5 font-semibold">
                      <Store size={11} /> Branch: {store.name}
                      {store.code ? ` (${store.code})` : ''}
                    </span>
                  )}
                </div>
                {biz.slogan && (
                  <p className="text-xs italic text-slate-400 mt-1">{biz.slogan}</p>
                )}
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1.5 md:text-right">
              {(store?.address || biz.address) && (
                <div className="flex items-center md:justify-end gap-1.5">
                  <MapPin size={12} className="text-slate-400 shrink-0" />
                  <span>{store?.address || biz.address}</span>
                </div>
              )}
              {(store?.phone || biz.phone) && (
                <div className="flex items-center md:justify-end gap-1.5">
                  <Phone size={12} className="text-slate-400 shrink-0" />
                  <span>{store?.phone || biz.phone}</span>
                </div>
              )}
              {(store?.email || biz.email) && (
                <div className="flex items-center md:justify-end gap-1.5">
                  <Mail size={12} className="text-slate-400 shrink-0" />
                  <span>{store?.email || biz.email}</span>
                </div>
              )}
              {biz.website && (
                <div className="flex items-center md:justify-end gap-1.5">
                  <Globe size={12} className="text-slate-400 shrink-0" />
                  <span>{biz.website}</span>
                </div>
              )}
            </div>
          </div>

          {catalogue.description && (
            <div className="px-6 sm:px-8 pb-6 text-sm text-slate-600 border-t border-slate-100 pt-4">
              {catalogue.description}
            </div>
          )}
        </div>

        {/* Search & Category Filter */}
        <div className="no-print flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10 bg-white"
              placeholder="Search products, SKU, or category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                  activeCategory === cat
                    ? 'text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
                style={activeCategory === cat ? { backgroundColor: brandColor } : undefined}
              >
                {cat === 'ALL' ? `All (${items.length})` : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {filteredItems.length === 0 ? (
          <div className="card p-12 text-center text-slate-400">
            <Package size={44} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No matching products found in this catalogue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredItems.map((item: any, idx: number) => (
              <div
                key={item.productId || idx}
                className="card overflow-hidden flex flex-col hover:shadow-md transition"
              >
                <div className="h-48 bg-slate-50 border-b border-slate-100 flex items-center justify-center p-4">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <Package size={40} className="text-slate-300" />
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {item.category || 'General'}
                      </span>
                      {showSku && item.sku && (
                        <span className="text-[10px] font-mono text-slate-400">{item.sku}</span>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{item.name}</h3>
                    {item.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                    )}
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    {showPrices ? (
                      <div className="text-base font-extrabold" style={{ color: brandColor }}>
                        {formatCurrency(item.unitPrice ?? 0, currency)}
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">Price on request</span>
                    )}
                    {showStockQty && (
                      <span className="badge bg-emerald-50 text-emerald-700 text-[10px]">
                        {item.stockQty ?? item.stockQuantity ?? 0} in stock
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <footer className="text-center text-xs text-slate-400 py-4">
          Powered by Storler Enterprise · {biz.name}
        </footer>
      </div>
    </div>
  );
}
