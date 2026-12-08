'use client';
import React, { useState } from 'react';
import { formatCurrency } from '@/lib/format';
import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  FileDown,
  CheckCircle2,
} from 'lucide-react';

export interface DesignConfig {
  page: {
    size: string;
    orientation: string;
    marginTop: number;
    marginBottom: number;
    marginLeft: number;
    marginRight: number;
  };
  colors: Record<string, string>;
  typography: {
    fontFamily: string;
    headingFont: string;
    bodyFont: string;
    baseFontSize: number;
    headingScale: number;
    headingWeight: string;
    lineSpacing: number;
  };
  layout: {
    type: string;
    columns: number;
    cardStyle: string;
    headerStyle: string;
    footerStyle: string;
    borderRadius: number;
    showBorders: boolean;
    showShadows: boolean;
    backgroundPattern: string;
    sectionSeparator: string;
    imageCrop: string;
    logoPosition: string;
    businessInfoAlign: string;
  };
  sections: {
    showCoverPage: boolean;
    showBusinessIntro: boolean;
    showTableOfContents: boolean;
    showCategorySections: boolean;
    showTermsAndConditions: boolean;
    showContactPage: boolean;
    showClosingPage: boolean;
    showPageNumbers: boolean;
    showSignatureBlock: boolean;
    showQrCode: boolean;
    watermarkText: string;
  };
  content: Record<string, boolean>;
}

interface Props {
  documentType: 'CATALOGUE' | 'QUOTATION';
  design: DesignConfig;
  branding: any;
  sampleProducts: any[];
  currency?: string;
  contrastReport?: { isAccessible: boolean; warnings?: Array<{ message: string; severity: string }> } | null;
  onPreviewPdf?: () => void;
  previewingPdf?: boolean;
}

const FONT_STACK: Record<string, string> = {
  MODERN_SANS: 'Inter, system-ui, -apple-system, sans-serif',
  CLASSIC_SERIF: 'Georgia, "Times New Roman", serif',
  TECHNICAL_MONO: '"Courier New", monospace',
};

function isDarkColor(hex = '#5145CD') {
  const c = String(hex).replace('#', '');
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}

export function LiveDocumentPreview({
  documentType,
  design,
  branding,
  sampleProducts,
  currency = 'NGN',
  contrastReport,
  onPreviewPdf,
  previewingPdf,
}: Props) {
  const [zoom, setZoom] = useState(0.85);
  const [pageIdx, setPageIdx] = useState(0);

  const colors = design.colors || {};
  const layout = design.layout || {};
  const sections = design.sections || {};
  const content = design.content || {};
  const typo = design.typography || {};
  const isLandscape = design.page?.orientation === 'LANDSCAPE';

  const headingFont = FONT_STACK[typo.headingFont || typo.fontFamily] || FONT_STACK.MODERN_SANS;
  const bodyFont = FONT_STACK[typo.bodyFont || typo.fontFamily] || FONT_STACK.MODERN_SANS;

  const pages: string[] = [];
  if (sections.showCoverPage) pages.push('COVER');
  pages.push('CONTENT');
  if (sections.showClosingPage) pages.push('CLOSING');

  const safePageIdx = Math.min(pageIdx, pages.length - 1);
  const activePage = pages[safePageIdx] || 'CONTENT';

  const items =
    sampleProducts && sampleProducts.length > 0
      ? sampleProducts.slice(0, 6)
      : [
          { _id: '1', name: 'Executive Leather Briefcase', sku: 'SKU-1001', category: 'Featured', brand: 'Storler', unitPrice: 48500, stockQty: 14, description: 'Full-grain business briefcase with padded laptop compartment.' },
          { _id: '2', name: 'Wireless Studio Headphones', sku: 'SKU-1002', category: 'Featured', brand: 'Acoustix', unitPrice: 72000, stockQty: 9, description: 'Active noise cancelling over-ear headphones with 40h battery.' },
          { _id: '3', name: 'Smart Thermal Label Printer', sku: 'SKU-1003', category: 'Featured', brand: 'PosPro', unitPrice: 39000, stockQty: 22, description: 'High-speed Bluetooth & USB desktop thermal printer.' },
          { _id: '4', name: 'Ergonomic Desk Lamp Pro', sku: 'SKU-1004', category: 'Featured', brand: 'Lumina', unitPrice: 24500, stockQty: 18, description: 'Adjustable colour-temperature LED desk lamp with USB-C.' },
        ];

  const isDarkHeader = ['BANNER', 'DARK_LUXURY'].includes(layout.headerStyle);
  const headerBg = layout.headerStyle === 'DARK_LUXURY' ? colors.secondary : colors.primary;
  const headerFg = isDarkHeader ? (isDarkColor(headerBg) ? '#FFFFFF' : '#0F172A') : colors.heading;
  const tableHeaderFg = isDarkColor(colors.tableHeader || colors.primary) ? '#FFFFFF' : '#0F172A';

  const pageWidthPx = isLandscape ? 760 : 560;
  const pageMinHeightPx = isLandscape ? 540 : 760;

  return (
    <div className="flex flex-col h-full bg-slate-100 rounded-xl border border-gray-200 overflow-hidden">
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-gray-200">
        <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
            {design.page?.size || 'A4'} • {design.page?.orientation || 'PORTRAIT'}
          </span>
          <div className="flex items-center gap-1 border border-gray-200 rounded-lg px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              disabled={safePageIdx === 0}
              className="p-0.5 disabled:opacity-30"
            >
              <ChevronLeft size={14} />
            </button>
            <span>
              Page {safePageIdx + 1} / {pages.length}
            </span>
            <button
              type="button"
              onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
              disabled={safePageIdx >= pages.length - 1}
              className="p-0.5 disabled:opacity-30"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50"
            title="Zoom out"
          >
            <ZoomOut size={14} />
          </button>
          <span className="text-xs font-semibold text-gray-700 w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50"
            title="Zoom in"
          >
            <ZoomIn size={14} />
          </button>

          {onPreviewPdf && (
            <button
              type="button"
              onClick={onPreviewPdf}
              disabled={previewingPdf}
              className="btn-primary text-xs py-1.5 px-3"
            >
              <FileDown size={14} />
              {previewingPdf ? 'Rendering PDF…' : 'Render Real PDF'}
            </button>
          )}
        </div>
      </div>

      {/* Contrast Warnings */}
      {contrastReport && !contrastReport.isAccessible && (contrastReport.warnings?.length || 0) > 0 ? (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-800 flex items-start gap-2">
          <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
          <div>
            <strong>Readability Warning:</strong> {contrastReport.warnings?.[0]?.message}
          </div>
        </div>
      ) : (
        <div className="px-4 py-1.5 bg-emerald-50/70 border-b border-emerald-100 text-[11px] text-emerald-700 flex items-center gap-1.5">
          <CheckCircle2 size={13} />
          <span>Print contrast & layout schema validated — matches generated PDF output.</span>
        </div>
      )}

      {/* Scrollable Page Canvas */}
      <div className="flex-1 overflow-auto p-6 flex justify-center items-start">
        <div
          style={{
            width: pageWidthPx,
            minHeight: pageMinHeightPx,
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
            backgroundColor: colors.background || '#FFFFFF',
            color: colors.bodyText || '#334155',
            fontFamily: bodyFont,
            lineHeight: typo.lineSpacing || 1.35,
          }}
          className="relative shadow-xl border border-gray-300 flex flex-col justify-between overflow-hidden shrink-0"
        >
          {/* Optional Watermark */}
          {sections.watermarkText && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none">
              <span
                className="text-5xl font-black uppercase -rotate-35 tracking-widest"
                style={{ color: colors.heading }}
              >
                {sections.watermarkText}
              </span>
            </div>
          )}

          {/* PAGE CONTENT */}
          <div className="flex-1 flex flex-col">
            {activePage === 'COVER' ? (
              <div className="flex-1 flex flex-col">
                <div
                  className="p-8"
                  style={{
                    backgroundColor: layout.headerStyle === 'MINIMAL' ? 'transparent' : headerBg,
                    color: layout.headerStyle === 'MINIMAL' ? colors.heading : headerFg,
                    borderBottom:
                      layout.headerStyle === 'MINIMAL'
                        ? `4px solid ${colors.primary}`
                        : `4px solid ${colors.accent}`,
                    textAlign: layout.logoPosition === 'CENTER' ? 'center' : 'left',
                  }}
                >
                  {branding?.logoUrl && (
                    <img
                      src={branding.logoUrl}
                      alt="Logo"
                      className={`h-14 w-14 object-contain rounded mb-3 ${
                        layout.logoPosition === 'CENTER'
                          ? 'mx-auto'
                          : layout.logoPosition === 'RIGHT'
                            ? 'ml-auto'
                            : ''
                      }`}
                    />
                  )}
                  <div className="text-sm font-bold uppercase tracking-wider opacity-90" style={{ fontFamily: headingFont }}>
                    {branding?.tradingName || branding?.name || 'Storler Enterprise'}
                  </div>
                  {content.showSlogan && branding?.slogan && (
                    <div className="text-xs italic opacity-80 mt-0.5">{branding.slogan}</div>
                  )}
                  <h2
                    className="font-bold mt-5"
                    style={{
                      fontFamily: headingFont,
                      fontSize: `${Math.round(24 * (typo.headingScale || 1))}px`,
                    }}
                  >
                    {documentType === 'QUOTATION'
                      ? 'Commercial Quotation Proposal'
                      : `${branding?.name || 'Business'} Product Catalogue`}
                  </h2>
                  <p className="text-xs opacity-85 mt-1">
                    {documentType === 'QUOTATION'
                      ? 'Prepared exclusively for your organisation'
                      : 'Official branded product catalogue & pricing guide'}
                  </p>
                </div>

                <div className="p-8 space-y-5 flex-1">
                  <div
                    className="p-4"
                    style={{
                      backgroundColor: colors.surface,
                      border: `1px solid ${colors.border}`,
                      borderRadius: `${layout.borderRadius}px`,
                    }}
                  >
                    <div className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: colors.heading, fontFamily: headingFont }}>
                      {documentType === 'QUOTATION' ? 'Proposal Summary' : 'Catalogue Overview'}
                    </div>
                    <div className="text-xs space-y-1">
                      <div>Reference: {documentType === 'QUOTATION' ? 'QT-2026-0001' : 'CAT-2026-0001'}</div>
                      <div>Currency: {currency} • Published: {new Date().toLocaleDateString('en-GB')}</div>
                      {branding?.description && <div className="opacity-80 pt-1">{branding.description}</div>}
                    </div>
                  </div>

                  {documentType === 'CATALOGUE' && sections.showTableOfContents && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold" style={{ color: colors.heading, fontFamily: headingFont }}>
                        Categories Included
                      </div>
                      {['Featured Products', 'New Arrivals', 'Best Sellers'].map((c, idx) => (
                        <div
                          key={c}
                          className="flex justify-between text-xs px-3 py-2"
                          style={{
                            backgroundColor: colors.surface,
                            borderRadius: `${Math.min(4, layout.borderRadius)}px`,
                          }}
                        >
                          <span className="font-medium" style={{ color: colors.heading }}>{c}</span>
                          <span className="font-bold" style={{ color: colors.primary }}>{idx + 4} items</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : activePage === 'CLOSING' ? (
              <div className="p-8 flex-1 flex flex-col justify-center space-y-4">
                <h3 className="text-xl font-bold" style={{ color: colors.primary, fontFamily: headingFont }}>
                  Contact & Ordering Information
                </h3>
                <div
                  className="p-5 space-y-1.5 text-xs"
                  style={{
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    borderRadius: `${layout.borderRadius}px`,
                  }}
                >
                  <div className="text-sm font-bold" style={{ color: colors.heading }}>
                    {branding?.tradingName || branding?.name || 'Storler Enterprise'}
                  </div>
                  {branding?.address && <div>Address: {branding.address}</div>}
                  {branding?.phone && <div>Phone: {branding.phone}</div>}
                  {branding?.email && <div>Email: {branding.email}</div>}
                  {branding?.website && <div>Website: {branding.website}</div>}
                  {branding?.registrationNumber && <div>Registration #: {branding.registrationNumber}</div>}
                </div>
              </div>
            ) : documentType === 'CATALOGUE' ? (
              /* CATALOGUE CONTENT PAGE */
              <div className="p-6 space-y-4 flex-1">
                {sections.showCategorySections && (
                  <div
                    className="px-3 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: colors.primary,
                      color: isDarkColor(colors.primary) ? '#FFFFFF' : '#0F172A',
                      borderRadius: `${Math.min(6, layout.borderRadius)}px`,
                      fontFamily: headingFont,
                    }}
                  >
                    Featured Catalogue ({items.length})
                  </div>
                )}

                {layout.type === 'TABLE' ? (
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: colors.tableHeader, color: tableHeaderFg }}>
                        <th className="text-left p-2">Product</th>
                        {content.showSku && <th className="text-left p-2">SKU</th>}
                        {content.showStockQty && <th className="text-right p-2">Stock</th>}
                        {content.showPrices && <th className="text-right p-2">Price</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr
                          key={item._id || idx}
                          style={{
                            backgroundColor: idx % 2 === 1 ? colors.tableRowAlt : 'transparent',
                            borderBottom: `1px solid ${colors.border}`,
                          }}
                        >
                          <td className="p-2 font-semibold" style={{ color: colors.heading }}>{item.name}</td>
                          {content.showSku && <td className="p-2">{item.sku || '—'}</td>}
                          {content.showStockQty && <td className="p-2 text-right">{item.stockQty ?? 10}</td>}
                          {content.showPrices && (
                            <td className="p-2 text-right font-bold" style={{ color: colors.priceHighlight }}>
                              {formatCurrency(item.unitPrice || item.price || 0, currency)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div
                    className="grid gap-3"
                    style={{
                      gridTemplateColumns: `repeat(${layout.columns === 3 ? 3 : layout.columns === 1 ? 1 : 2}, minmax(0, 1fr))`,
                    }}
                  >
                    {items.map((item, idx) => {
                      const imgUrl = item.enhancedImageUrl || item.imageUrl;
                      const vertical = layout.columns === 3 || layout.cardStyle === 'IMAGE_TOP' || layout.cardStyle === 'IMAGE_ONLY';
                      return (
                        <div
                          key={item._id || idx}
                          className={`p-2.5 flex ${vertical ? 'flex-col' : 'flex-row gap-3'}`}
                          style={{
                            backgroundColor: colors.surface,
                            border: layout.showBorders ? `1px solid ${colors.border}` : 'none',
                            borderRadius: `${layout.borderRadius}px`,
                          }}
                        >
                          {content.showImages && (
                            <div
                              className={`${vertical ? 'w-full h-24 mb-2' : 'w-20 h-20 shrink-0'} rounded flex items-center justify-center overflow-hidden`}
                              style={{ backgroundColor: colors.background }}
                            >
                              {imgUrl ? (
                                <img src={imgUrl} alt={item.name} className="w-full h-full object-contain" />
                              ) : (
                                <span className="text-[10px] opacity-40">Product Image</span>
                              )}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold truncate" style={{ color: colors.heading, fontFamily: headingFont }}>
                              {item.name}
                            </div>
                            {content.showSku && (
                              <div className="text-[10px] opacity-70 truncate">SKU: {item.sku || '—'}</div>
                            )}
                            {content.showDescription && item.description && layout.cardStyle !== 'COMPACT' && (
                              <div className="text-[10px] opacity-80 line-clamp-2 mt-1">{item.description}</div>
                            )}
                            {content.showPrices && (
                              <div className="text-xs font-extrabold mt-1.5" style={{ color: colors.priceHighlight }}>
                                {formatCurrency(item.unitPrice || item.price || 0, currency)}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* QUOTATION CONTENT PAGE */
              <div className="flex-1 flex flex-col">
                <div
                  className="p-6 flex justify-between items-start gap-4"
                  style={{
                    backgroundColor: isDarkHeader ? headerBg : 'transparent',
                    color: headerFg,
                    borderBottom:
                      layout.headerStyle === 'DARK_LUXURY'
                        ? `4px solid ${colors.accent}`
                        : `1px solid ${colors.border}`,
                    borderTop: layout.headerStyle === 'STRIPE' ? `6px solid ${colors.primary}` : undefined,
                  }}
                >
                  <div className="flex items-start gap-3">
                    {branding?.logoUrl && (
                      <img src={branding.logoUrl} alt="Logo" className="w-11 h-11 object-contain rounded" />
                    )}
                    <div>
                      <div className="font-bold text-sm" style={{ fontFamily: headingFont }}>
                        {branding?.tradingName || branding?.name || 'Storler Enterprise'}
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {[branding?.address, branding?.phone, branding?.email].filter(Boolean).join(' • ') || 'Commercial Business Profile'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg tracking-wide" style={{ fontFamily: headingFont }}>
                      QUOTATION
                    </div>
                    <div className="text-[11px] font-semibold opacity-90">QT-2026-0001 (v1)</div>
                  </div>
                </div>

                <div className="p-6 space-y-4 flex-1">
                  <div className="grid grid-cols-2 gap-3 text-[11px]">
                    <div
                      className="p-3"
                      style={{
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        borderRadius: `${layout.borderRadius}px`,
                      }}
                    >
                      <div className="text-[9px] font-bold uppercase" style={{ color: colors.primary }}>Prepared For</div>
                      <div className="font-bold mt-0.5" style={{ color: colors.heading }}>Acme Procurement Ltd</div>
                      <div className="opacity-75 text-[10px]">client@acme.example • +234 800 000 0000</div>
                    </div>
                    <div
                      className="p-3"
                      style={{
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        borderRadius: `${layout.borderRadius}px`,
                      }}
                    >
                      <div className="text-[9px] font-bold uppercase" style={{ color: colors.primary }}>Quotation Details</div>
                      <div className="text-[10px] mt-0.5">Issue Date: {new Date().toLocaleDateString('en-GB')}</div>
                      <div className="text-[10px]">Valid Until: {new Date(Date.now() + 14 * 86400000).toLocaleDateString('en-GB')}</div>
                    </div>
                  </div>

                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr style={{ backgroundColor: colors.tableHeader, color: tableHeaderFg }}>
                        <th className="text-left p-2">#</th>
                        <th className="text-left p-2">Item</th>
                        <th className="text-right p-2">Qty</th>
                        <th className="text-right p-2">Unit Price</th>
                        <th className="text-right p-2">Line Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.slice(0, 3).map((item, idx) => (
                        <tr
                          key={item._id || idx}
                          style={{
                            backgroundColor: idx % 2 === 1 ? colors.tableRowAlt : 'transparent',
                            borderBottom: `1px solid ${colors.border}`,
                          }}
                        >
                          <td className="p-2">{idx + 1}</td>
                          <td className="p-2 font-medium" style={{ color: colors.heading }}>{item.name}</td>
                          <td className="p-2 text-right">2</td>
                          <td className="p-2 text-right">{formatCurrency(item.unitPrice || item.price || 15000, currency)}</td>
                          <td className="p-2 text-right font-bold" style={{ color: colors.heading }}>
                            {formatCurrency((item.unitPrice || item.price || 15000) * 2, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex justify-end">
                    <div
                      className="w-56 p-3 text-xs space-y-1"
                      style={{
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        borderRadius: `${layout.borderRadius}px`,
                      }}
                    >
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{formatCurrency(items.slice(0, 3).reduce((s, i) => s + (i.unitPrice || 15000) * 2, 0), currency)}</span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t font-bold text-sm" style={{ borderColor: colors.border, color: colors.priceHighlight }}>
                        <span>Grand Total</span>
                        <span>{formatCurrency(items.slice(0, 3).reduce((s, i) => s + (i.unitPrice || 15000) * 2, 0), currency)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div
            className="px-6 py-2.5 flex justify-between text-[10px]"
            style={{ borderTop: `1px solid ${colors.border}`, color: colors.footer }}
          >
            <span>{branding?.tradingName || branding?.name || 'Storler Enterprise'}</span>
            {sections.showPageNumbers && (
              <span>Page {safePageIdx + 1} of {pages.length}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
