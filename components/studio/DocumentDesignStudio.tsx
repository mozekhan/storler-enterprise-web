'use client';
import React, { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { LiveDocumentPreview, DesignConfig } from './LiveDocumentPreview';
import {
  Palette,
  Layout,
  Sparkles,
  Building2,
  Layers,
  Undo2,
  Redo2,
  RotateCcw,
  Save,
  Copy,
  Star,
  Trash2,
  Upload,
  Wand2,
  Check,
  BookOpen,
  FileText,
} from 'lucide-react';

type StudioTab = 'templates' | 'branding' | 'colors' | 'layout' | 'ai';

const AI_EXAMPLE_PROMPTS = {
  CATALOGUE: [
    'Create a premium catalogue for an electronics store using navy blue, gold and white with large product images and modern typography.',
    'Design a wholesale product price list using emerald green and white displaying SKU codes, unit prices and stock quantities.',
    'Design a modern supermarket catalogue with a three-column product grid, promotional prices and category sections.',
  ],
  QUOTATION: [
    'Create a luxury quotation template using black and gold with a cover page, elegant serif headings and formal payment summary.',
    'Create a clean minimal quotation template for a building materials supplier with structured columns and clear totals.',
    'Design a corporate project quotation proposal using corporate blue and white with formal terms and signature areas.',
  ],
};

const COLOR_LABELS: Array<[string, string]> = [
  ['primary', 'Primary Brand'],
  ['secondary', 'Secondary'],
  ['accent', 'Accent'],
  ['heading', 'Heading Text'],
  ['bodyText', 'Body Text'],
  ['background', 'Page Background'],
  ['surface', 'Card Surface'],
  ['border', 'Border'],
  ['tableHeader', 'Table Header'],
  ['tableRowAlt', 'Table Alt Row'],
  ['priceHighlight', 'Price Highlight'],
  ['discount', 'Discount Badge'],
  ['footer', 'Footer Text'],
];

export function DocumentDesignStudio({ initialType = 'CATALOGUE' }: { initialType?: 'CATALOGUE' | 'QUOTATION' }) {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';

  const [documentType, setDocumentType] = useState<'CATALOGUE' | 'QUOTATION'>(initialType);
  const [activeTab, setActiveTab] = useState<StudioTab>('templates');
  const [templateFilter, setTemplateFilter] = useState<'ALL' | 'OFFICIAL' | 'CUSTOM' | 'AI'>('ALL');

  const [meta, setMeta] = useState<any>(null);
  const [templates, setTemplates] = useState<any>({ official: [], custom: [], aiGenerated: [], all: [] });
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [design, setDesign] = useState<DesignConfig | null>(null);
  const [history, setHistory] = useState<DesignConfig[]>([]);
  const [future, setFuture] = useState<DesignConfig[]>([]);
  const [contrastReport, setContrastReport] = useState<any>(null);

  const [branding, setBranding] = useState<any>(null);
  const [sampleProducts, setSampleProducts] = useState<any[]>([]);
  const [suggestedLogoPalette, setSuggestedLogoPalette] = useState<any>(null);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRefineText, setAiRefineText] = useState('');
  const [aiResult, setAiResult] = useState<any>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewingPdf, setPreviewingPdf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [metaRes, tplRes, brandRes, prodRes] = await Promise.all([
        api.get('/v1/document-design/meta'),
        api.get('/v1/document-design/templates', { params: { documentType } }),
        api.get('/v1/document-design/branding'),
        api.get('/products', { params: { limit: 12 } }).catch(() => ({ data: { data: [] } })),
      ]);

      const m = metaRes.data.data;
      const tpls = tplRes.data.data;
      const br = brandRes.data.data;
      const prods = prodRes.data.data?.products || prodRes.data.data || [];

      setMeta(m);
      setTemplates(tpls);
      setBranding(br);
      setSampleProducts(Array.isArray(prods) ? prods : []);

      const initialTpl =
        (tpls.all || []).find((t: any) => t.isDefault) ||
        (tpls.official || [])[0] ||
        null;

      if (initialTpl) {
        setSelectedTemplate(initialTpl);
        setDesign(initialTpl.designConfiguration);
        setSaveName(initialTpl.isOfficial ? `${initialTpl.name} Custom` : initialTpl.name);
        setContrastReport(initialTpl.contrastReport || null);
        setHistory([]);
        setFuture([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load Document Design Studio');
    } finally {
      setLoading(false);
    }
  }, [documentType]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const commitDesign = useCallback((nextDesign: DesignConfig) => {
    setDesign((prev) => {
      if (prev) setHistory((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return nextDesign;
    });
    api
      .post('/v1/document-design/validate-contrast', { colors: nextDesign.colors })
      .then((res) => setContrastReport(res.data.data))
      .catch(() => {});
  }, []);

  const updateSection = (section: keyof DesignConfig, patch: Record<string, any>) => {
    if (!design) return;
    commitDesign({
      ...design,
      [section]: { ...(design[section] as any), ...patch },
    });
  };

  const handleUndo = () => {
    if (history.length === 0 || !design) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [design, ...f]);
    setDesign(prev);
  };

  const handleRedo = () => {
    if (future.length === 0 || !design) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, design]);
    setDesign(next);
  };

  const handleReset = () => {
    if (!selectedTemplate) return;
    commitDesign(selectedTemplate.designConfiguration);
    setNotice('Restored selected template defaults.');
  };

  const selectTemplate = (tpl: any) => {
    setSelectedTemplate(tpl);
    setDesign(tpl.designConfiguration);
    setSaveName(tpl.isOfficial ? `${tpl.name} Custom` : tpl.name);
    setContrastReport(tpl.contrastReport || null);
    setHistory([]);
    setFuture([]);
    setNotice(`Selected template "${tpl.name}".`);
  };

  const handleSaveTemplate = async (asNew = false) => {
    if (!design) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (!asNew && selectedTemplate && !selectedTemplate.isOfficial) {
        const res = await api.patch(`/v1/document-design/templates/${selectedTemplate._id}`, {
          name: saveName || selectedTemplate.name,
          designConfiguration: design,
        });
        setSelectedTemplate(res.data.data);
        setNotice(`Saved changes to "${res.data.data.name}" (v${res.data.data.version}).`);
      } else {
        const res = await api.post('/v1/document-design/templates', {
          name: saveName || `Custom ${documentType === 'QUOTATION' ? 'Quotation' : 'Catalogue'}`,
          description: selectedTemplate?.description || 'Customised business document template',
          documentType,
          industry: branding?.industry || 'General Business',
          designConfiguration: design,
          ownership: aiResult ? 'AI' : 'BUSINESS',
          aiMetadata: aiResult?.aiMetadata,
        });
        setSelectedTemplate(res.data.data);
        setNotice(`Saved new reusable template "${res.data.data.name}".`);
      }
      const tplRes = await api.get('/v1/document-design/templates', { params: { documentType } });
      setTemplates(tplRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (tplId: string) => {
    try {
      const res = await api.post(`/v1/document-design/templates/${tplId}/set-default`, { documentType });
      setNotice(`"${res.data.data.templateName}" is now your default ${documentType.toLowerCase()} template.`);
      const tplRes = await api.get('/v1/document-design/templates', { params: { documentType } });
      setTemplates(tplRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not set default template');
    }
  };

  const handleDuplicate = async (tplId: string) => {
    try {
      const res = await api.post(`/v1/document-design/templates/${tplId}/duplicate`);
      setNotice(`Duplicated template as "${res.data.data.name}".`);
      const tplRes = await api.get('/v1/document-design/templates', { params: { documentType } });
      setTemplates(tplRes.data.data);
      selectTemplate(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not duplicate template');
    }
  };

  const handleDelete = async (tplId: string) => {
    if (!confirm('Delete this custom template permanently?')) return;
    try {
      await api.delete(`/v1/document-design/templates/${tplId}`);
      setNotice('Template deleted.');
      loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not delete template');
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branding) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/v1/document-design/branding', branding);
      setBranding(res.data.data);
      setNotice('Business brand identity saved across catalogues & quotations.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save brand identity');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('logo', file);
      formData.append('assetType', 'logo');
      const res = await api.post('/v1/document-design/branding/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBranding((b: any) => ({ ...b, logoUrl: res.data.data.url }));
      setNotice('Business logo uploaded successfully.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Logo upload failed');
    } finally {
      setSaving(false);
    }
  };

  const handleAnalyseLogoColors = async () => {
    setAiBusy(true);
    setError('');
    try {
      const res = await api.post('/v1/document-design/ai/analyse-brand', {
        logoUrl: branding?.logoUrl,
      });
      setSuggestedLogoPalette(res.data.data);
      setNotice('AI analysed your logo and suggested a matching brand colour palette.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Upload a logo first to analyse brand colours.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiBusy(true);
    setError('');
    try {
      const res = await api.post('/v1/document-design/ai/generate', {
        documentType,
        prompt: aiPrompt.trim(),
        industry: branding?.industry,
      });
      const generated = res.data.data;
      setAiResult(generated);
      commitDesign(generated.designConfiguration);
      setSaveName(generated.name);
      setContrastReport(generated.contrastReport);
      setNotice(`AI Design Studio generated "${generated.name}". Review the live preview and save when ready.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'AI template generation failed');
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiRefine = async () => {
    if (!aiRefineText.trim() || !design) return;
    setAiBusy(true);
    setError('');
    try {
      const res = await api.post('/v1/document-design/ai/refine', {
        documentType,
        designConfiguration: design,
        instruction: aiRefineText.trim(),
      });
      commitDesign(res.data.data.designConfiguration);
      setContrastReport(res.data.data.contrastReport);
      setNotice(res.data.data.changeSummary || 'Applied AI design refinement.');
      setAiRefineText('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'AI refinement failed');
    } finally {
      setAiBusy(false);
    }
  };

  const handleReferenceUpload = async (file: File) => {
    setAiBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('reference', file);
      formData.append('documentType', documentType);
      const res = await api.post('/v1/document-design/ai/analyse-reference', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAiResult(res.data.data);
      commitDesign(res.data.data.designConfiguration);
      setSaveName(res.data.data.name);
      setNotice('Generated an original template inspired by your visual reference.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Reference analysis failed');
    } finally {
      setAiBusy(false);
    }
  };

  const handlePreviewPdf = async () => {
    if (!selectedTemplate || !design) return;
    setPreviewingPdf(true);
    setError('');
    try {
      const res = await api.post(
        `/v1/document-design/templates/${selectedTemplate._id || selectedTemplate.code}/preview`,
        { documentType, designConfiguration: design, brandingOverrides: branding },
        { responseType: 'blob' },
      );
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to render preview PDF');
    } finally {
      setPreviewingPdf(false);
    }
  };

  const visibleTemplates =
    templateFilter === 'OFFICIAL'
      ? templates.official || []
      : templateFilter === 'CUSTOM'
        ? templates.custom || []
        : templateFilter === 'AI'
          ? templates.aiGenerated || []
          : templates.all || [];

  if (loading || !design) {
    return <div className="card p-12 text-center text-gray-500">Loading Storler Document Design Studio…</div>;
  }

  return (
    <div className="space-y-4">
      {/* Studio Top Bar */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setDocumentType('CATALOGUE')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                documentType === 'CATALOGUE' ? 'bg-white shadow text-primary' : 'text-gray-600'
              }`}
            >
              <BookOpen size={14} /> Catalogue Designer (15+)
            </button>
            <button
              type="button"
              onClick={() => setDocumentType('QUOTATION')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                documentType === 'QUOTATION' ? 'bg-white shadow text-primary' : 'text-gray-600'
              }`}
            >
              <FileText size={14} /> Quotation Designer (10+)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleUndo} disabled={history.length === 0} className="btn-ghost border border-gray-200 text-xs py-1.5 px-2.5 disabled:opacity-40" title="Undo">
            <Undo2 size={14} />
          </button>
          <button type="button" onClick={handleRedo} disabled={future.length === 0} className="btn-ghost border border-gray-200 text-xs py-1.5 px-2.5 disabled:opacity-40" title="Redo">
            <Redo2 size={14} />
          </button>
          <button type="button" onClick={handleReset} className="btn-ghost border border-gray-200 text-xs py-1.5 px-2.5" title="Reset to template defaults">
            <RotateCcw size={14} /> Reset
          </button>
          <input
            className="input text-xs py-1.5 w-44"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="Template name"
          />
          {selectedTemplate && !selectedTemplate.isOfficial && (
            <button type="button" disabled={saving} onClick={() => handleSaveTemplate(false)} className="btn-secondary text-xs py-1.5 px-3">
              <Save size={14} /> Save
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => handleSaveTemplate(true)} className="btn-primary text-xs py-1.5 px-3">
            <Save size={14} /> Save as New Template
          </button>
        </div>
      </div>

      {notice && <div className="rounded-lg bg-indigo-50 border border-indigo-200 px-4 py-2.5 text-xs text-indigo-800">{notice}</div>}
      {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">{error}</div>}

      {/* Two-Panel Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Editor Controls */}
        <div className="xl:col-span-5 card overflow-hidden flex flex-col max-h-[820px]">
          <div className="grid grid-cols-5 border-b border-gray-200 bg-gray-50">
            {[
              { id: 'templates', label: 'Templates', icon: Layers },
              { id: 'branding', label: 'Brand', icon: Building2 },
              { id: 'colors', label: 'Colours', icon: Palette },
              { id: 'layout', label: 'Layout', icon: Layout },
              { id: 'ai', label: 'AI Studio', icon: Sparkles },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as StudioTab)}
                  className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-semibold border-b-2 transition ${
                    active ? 'border-primary text-primary bg-white' : 'border-transparent text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon size={15} className="mb-0.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 overflow-y-auto space-y-4 flex-1">
            {/* TAB 1: TEMPLATE LIBRARY */}
            {activeTab === 'templates' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(['ALL', 'OFFICIAL', 'CUSTOM', 'AI'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTemplateFilter(f)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        templateFilter === f ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {f === 'ALL' ? `All (${templates.all?.length || 0})` : f === 'OFFICIAL' ? `Official (${templates.official?.length || 0})` : f === 'CUSTOM' ? `My Templates (${templates.custom?.length || 0})` : `AI (${templates.aiGenerated?.length || 0})`}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleTemplates.map((tpl: any) => {
                    const isSelected = String(selectedTemplate?._id || selectedTemplate?.code) === String(tpl._id || tpl.code);
                    const pColors = tpl.designConfiguration?.colors || {};
                    return (
                      <div
                        key={tpl._id || tpl.code}
                        onClick={() => selectTemplate(tpl)}
                        className={`rounded-xl border p-3 cursor-pointer transition flex flex-col justify-between ${
                          isSelected ? 'border-primary ring-2 ring-primary/20 bg-indigo-50/30' : 'border-gray-200 hover:border-gray-300 bg-white'
                        }`}
                      >
                        <div>
                          {/* Visual Miniature Thumbnail */}
                          <div
                            className="h-20 rounded-lg mb-2.5 overflow-hidden border flex flex-col"
                            style={{ backgroundColor: pColors.background || '#FFF', borderColor: pColors.border || '#E5E7EB' }}
                          >
                            <div className="h-6 px-2 flex items-center justify-between" style={{ backgroundColor: pColors.primary || '#5145CD' }}>
                              <div className="w-8 h-1.5 rounded bg-white/80" />
                              <div className="w-4 h-1.5 rounded" style={{ backgroundColor: pColors.accent || '#10B981' }} />
                            </div>
                            <div className="p-2 grid grid-cols-3 gap-1 flex-1">
                              {[0, 1, 2].map((i) => (
                                <div key={i} className="rounded" style={{ backgroundColor: pColors.surface || '#F3F4F6', border: `1px solid ${pColors.border || '#E5E7EB'}` }} />
                              ))}
                            </div>
                          </div>

                          <div className="flex items-start justify-between gap-1">
                            <div className="font-bold text-xs text-gray-900">{tpl.name}</div>
                            {tpl.isDefault && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold">Default</span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{tpl.description}</div>
                          <div className="text-[10px] text-indigo-600 font-medium mt-1">
                            {tpl.industry} • {tpl.designConfiguration?.layout?.type?.replace(/_/g, ' ')}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 mt-2.5 pt-2 border-t border-gray-100">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleSetDefault(tpl._id || tpl.code); }}
                            className="text-[10px] font-semibold text-gray-600 hover:text-primary inline-flex items-center gap-1"
                          >
                            <Star size={11} /> Set Default
                          </button>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleDuplicate(tpl._id || tpl.code); }}
                              className="text-[10px] text-gray-500 hover:text-gray-900"
                              title="Duplicate"
                            >
                              <Copy size={12} />
                            </button>
                            {!tpl.isOfficial && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDelete(tpl._id); }}
                                className="text-[10px] text-red-500 hover:text-red-700"
                                title="Delete"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 2: BUSINESS BRANDING */}
            {activeTab === 'branding' && branding && (
              <form onSubmit={handleSaveBranding} className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200">
                  {branding.logoUrl ? (
                    <img src={branding.logoUrl} alt="Logo" className="w-14 h-14 object-contain rounded-lg bg-white border p-1" />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-gray-200 flex items-center justify-center text-[10px] text-gray-500">No Logo</div>
                  )}
                  <div className="flex-1 space-y-1.5">
                    <label className="btn-secondary text-xs py-1 px-2.5 cursor-pointer inline-flex">
                      <Upload size={13} /> Upload Logo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={aiBusy || !branding.logoUrl}
                      onClick={handleAnalyseLogoColors}
                      className="btn-ghost border border-indigo-200 text-indigo-700 text-xs py-1 px-2.5 ml-1.5"
                    >
                      <Wand2 size={13} /> AI Extract Logo Colours
                    </button>
                  </div>
                </div>

                {suggestedLogoPalette && (
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                    <div className="text-xs font-bold text-indigo-900">AI Suggested Brand Palette</div>
                    <div className="flex gap-1.5">
                      {suggestedLogoPalette.dominantColors?.map((hex: string) => (
                        <div key={hex} className="flex items-center gap-1 bg-white px-2 py-1 rounded border text-[10px] font-mono">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: hex }} />
                          {hex}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateSection('colors', suggestedLogoPalette.suggestedPalette);
                          setBranding((b: any) => ({ ...b, brandPalette: suggestedLogoPalette.suggestedPalette, brandColor: suggestedLogoPalette.suggestedPalette.primary }));
                          setSuggestedLogoPalette(null);
                          setNotice('Applied AI logo colours to your live document design.');
                        }}
                        className="btn-primary text-xs py-1 px-2.5"
                      >
                        <Check size={12} /> Accept Palette
                      </button>
                      <button type="button" onClick={() => setSuggestedLogoPalette(null)} className="btn-ghost text-xs py-1 px-2">
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="label text-xs">Business Name</label>
                    <input className="input text-xs" value={branding.name || ''} onChange={(e) => setBranding({ ...branding, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="label text-xs">Industry</label>
                    <input className="input text-xs" value={branding.industry || ''} onChange={(e) => setBranding({ ...branding, industry: e.target.value })} placeholder="e.g. Electronics" />
                  </div>
                  <div className="col-span-2">
                    <label className="label text-xs">Brand Slogan</label>
                    <input className="input text-xs" value={branding.slogan || ''} onChange={(e) => setBranding({ ...branding, slogan: e.target.value })} placeholder="Quality you can trust" />
                  </div>
                  <div>
                    <label className="label text-xs">Registration #</label>
                    <input className="input text-xs" value={branding.registrationNumber || ''} onChange={(e) => setBranding({ ...branding, registrationNumber: e.target.value })} />
                  </div>
                  <div>
                    <label className="label text-xs">Tax ID / TIN</label>
                    <input className="input text-xs" value={branding.taxId || ''} onChange={(e) => setBranding({ ...branding, taxId: e.target.value })} />
                  </div>
                  <div>
                    <label className="label text-xs">Phone</label>
                    <input className="input text-xs" value={branding.phone || ''} onChange={(e) => setBranding({ ...branding, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="label text-xs">Email</label>
                    <input className="input text-xs" value={branding.email || ''} onChange={(e) => setBranding({ ...branding, email: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="label text-xs">Website</label>
                    <input className="input text-xs" value={branding.website || ''} onChange={(e) => setBranding({ ...branding, website: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="label text-xs">Business Address</label>
                    <input className="input text-xs" value={branding.address || ''} onChange={(e) => setBranding({ ...branding, address: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <label className="label text-xs">Brand Description</label>
                    <textarea className="input text-xs" rows={2} value={branding.description || ''} onChange={(e) => setBranding({ ...branding, description: e.target.value })} />
                  </div>
                </div>

                <button type="submit" disabled={saving} className="btn-primary w-full text-xs">
                  {saving ? 'Saving Identity…' : 'Save Business Brand Identity'}
                </button>
              </form>
            )}

            {/* TAB 3: COLOUR PALETTE CUSTOMISER */}
            {activeTab === 'colors' && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-bold text-gray-800 mb-2">15 Professional Palettes</div>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {(meta?.predefinedPalettes || []).map((pal: any) => (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => updateSection('colors', pal.colors)}
                        className="p-2 rounded-lg border border-gray-200 hover:border-primary text-left bg-white transition"
                      >
                        <div className="flex gap-1 mb-1">
                          {[pal.colors.primary, pal.colors.secondary, pal.colors.accent, pal.colors.background].map((c: string, i: number) => (
                            <span key={i} className="w-4 h-4 rounded-full border border-gray-200" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <div className="text-[11px] font-semibold text-gray-800 truncate">{pal.name}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-3">
                  <div className="text-xs font-bold text-gray-800 mb-2">Customise Individual Colours (HEX)</div>
                  <div className="grid grid-cols-2 gap-2">
                    {COLOR_LABELS.map(([key, label]) => (
                      <div key={key} className="flex items-center gap-2 p-1.5 rounded-lg border border-gray-200 bg-gray-50">
                        <input
                          type="color"
                          value={design.colors[key] || '#5145CD'}
                          onChange={(e) => updateSection('colors', { [key]: e.target.value.toUpperCase() })}
                          className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-semibold text-gray-700 truncate">{label}</div>
                          <input
                            className="w-full text-[11px] font-mono bg-transparent text-gray-900 focus:outline-none"
                            value={design.colors[key] || ''}
                            onChange={(e) => updateSection('colors', { [key]: e.target.value.toUpperCase() })}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: LAYOUT, TYPOGRAPHY & SECTIONS */}
            {activeTab === 'layout' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="label text-xs">Page Size</label>
                    <select className="input text-xs" value={design.page.size} onChange={(e) => updateSection('page', { size: e.target.value })}>
                      {Object.entries(meta?.pageSizes || { A4: { label: 'A4' } }).map(([k, v]: any) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Orientation</label>
                    <select className="input text-xs" value={design.page.orientation} onChange={(e) => updateSection('page', { orientation: e.target.value })}>
                      <option value="PORTRAIT">Portrait</option>
                      <option value="LANDSCAPE">Landscape</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Typography</label>
                    <select className="input text-xs" value={design.typography.fontFamily} onChange={(e) => updateSection('typography', { fontFamily: e.target.value, headingFont: e.target.value, bodyFont: e.target.value })}>
                      {(meta?.fontFamilies || []).map((f: any) => (
                        <option key={f.key} value={f.key}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Header Style</label>
                    <select className="input text-xs" value={design.layout.headerStyle} onChange={(e) => updateSection('layout', { headerStyle: e.target.value })}>
                      {(meta?.headerStyles || ['BANNER', 'MINIMAL', 'SPLIT', 'DARK_LUXURY', 'STRIPE']).map((h: string) => (
                        <option key={h} value={h}>{h.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Layout Type</label>
                    <select
                      className="input text-xs"
                      value={design.layout.type}
                      onChange={(e) => {
                        const t = e.target.value;
                        const cols = t === 'THREE_COLUMN' ? 3 : t === 'TABLE' || t === 'SINGLE_COLUMN' || t === 'LIST' ? 1 : 2;
                        updateSection('layout', { type: t, columns: cols });
                      }}
                    >
                      {(meta?.layoutTypes || []).map((l: string) => (
                        <option key={l} value={l}>{l.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Product Card Style</label>
                    <select className="input text-xs" value={design.layout.cardStyle} onChange={(e) => updateSection('layout', { cardStyle: e.target.value })}>
                      {(meta?.productCardStyles || []).map((c: string) => (
                        <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Logo Position</label>
                    <select className="input text-xs" value={design.layout.logoPosition} onChange={(e) => updateSection('layout', { logoPosition: e.target.value })}>
                      <option value="LEFT">Left</option>
                      <option value="CENTER">Center</option>
                      <option value="RIGHT">Right</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">Watermark Text (Optional)</label>
                    <input className="input text-xs" value={design.sections.watermarkText || ''} onChange={(e) => updateSection('sections', { watermarkText: e.target.value })} placeholder="e.g. CONFIDENTIAL" />
                  </div>
                </div>

                <div className="border-t pt-3">
                  <div className="font-bold text-gray-800 mb-2">Document Sections</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['showCoverPage', 'Cover Page'],
                      ['showTableOfContents', 'Table of Contents'],
                      ['showCategorySections', 'Category Banners'],
                      ['showTermsAndConditions', 'Terms & Conditions'],
                      ['showClosingPage', 'Closing Contact Page'],
                      ['showSignatureBlock', 'Signature Block'],
                      ['showPageNumbers', 'Page Numbers'],
                      ['showQrCode', 'QR Verification'],
                    ].map(([k, label]) => (
                      <label key={k} className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean((design.sections as any)[k])}
                          onChange={(e) => updateSection('sections', { [k]: e.target.checked })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-3">
                  <div className="font-bold text-gray-800 mb-2">Content Visibility</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ['showImages', 'Product Images'],
                      ['preferEnhancedImages', 'AI Studio Photos'],
                      ['showPrices', 'Show Prices'],
                      ['showSku', 'Show SKUs'],
                      ['showStockQty', 'Stock Availability'],
                      ['showDescription', 'Descriptions'],
                      ['showBrand', 'Brand Names'],
                      ['showRegistrationDetails', 'Business Reg / TIN'],
                    ].map(([k, label]) => (
                      <label key={k} className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(design.content[k])}
                          onChange={(e) => updateSection('content', { [k]: e.target.checked })}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: AI DESIGN STUDIO */}
            {activeTab === 'ai' && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-900">
                    <Sparkles size={15} className="text-indigo-600" />
                    AI Template Generator
                  </div>
                  <textarea
                    className="input text-xs bg-white"
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={`Describe the ${documentType.toLowerCase()} template you want (colours, industry, layout, typography)…`}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {AI_EXAMPLE_PROMPTS[documentType].map((ex, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAiPrompt(ex)}
                        className="text-[10px] px-2 py-1 rounded bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-left"
                      >
                        {ex.slice(0, 58)}…
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={aiBusy || !aiPrompt.trim()}
                    onClick={handleAiGenerate}
                    className="btn-primary w-full text-xs"
                  >
                    <Wand2 size={14} /> {aiBusy ? 'Designing with AI…' : 'Generate New AI Template'}
                  </button>
                </div>

                {/* Iterative AI Refinement */}
                <div className="p-3 rounded-xl border border-gray-200 bg-white space-y-2">
                  <div className="font-bold text-xs text-gray-900">Iterative AI Refinement</div>
                  <p className="text-[11px] text-gray-500">
                    Refine the current preview in plain language without altering any prices or totals.
                  </p>
                  <div className="flex gap-2">
                    <input
                      className="input text-xs flex-1"
                      value={aiRefineText}
                      onChange={(e) => setAiRefineText(e.target.value)}
                      placeholder="e.g. Change primary colour to emerald green and use landscape"
                    />
                    <button
                      type="button"
                      disabled={aiBusy || !aiRefineText.trim()}
                      onClick={handleAiRefine}
                      className="btn-secondary text-xs px-3"
                    >
                      Apply
                    </button>
                  </div>
                </div>

                {/* Reference Design Upload */}
                <div className="p-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 space-y-2">
                  <div className="font-bold text-xs text-gray-800">Visual Reference Inspiration</div>
                  <p className="text-[11px] text-gray-500">
                    Upload a reference design image. AI creates an original template inspired by its palette & layout.
                  </p>
                  <label className="btn-secondary text-xs py-1.5 px-3 cursor-pointer inline-flex">
                    <Upload size={13} /> Upload Reference Image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleReferenceUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Live Document Preview */}
        <div className="xl:col-span-7 h-[820px]">
          <LiveDocumentPreview
            documentType={documentType}
            design={design}
            branding={branding}
            sampleProducts={sampleProducts}
            currency={currency}
            contrastReport={contrastReport}
            onPreviewPdf={handlePreviewPdf}
            previewingPdf={previewingPdf}
          />
        </div>
      </div>
    </div>
  );
}
