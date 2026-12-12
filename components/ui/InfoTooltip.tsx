'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { FIELD_HELP, FieldHelpEntry } from '@/lib/fieldHelp';

export interface InfoTooltipProps {
  infoKey?: string;
  info?: string | FieldHelpEntry;
  label?: string;
  className?: string;
}

/**
 * Accessible desktop/mobile contextual field info icon.
 * - Hover shows a concise single-line tooltip.
 * - Click opens a full explanation popover (with example), dismissible via click-outside or Escape.
 */
export function InfoTooltip({ infoKey, info, label, className = '' }: InfoTooltipProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  const entry: FieldHelpEntry | null = info
    ? typeof info === 'string'
      ? { title: label || 'Field Info', short: info, description: info }
      : info
    : infoKey && FIELD_HELP[infoKey]
    ? FIELD_HELP[infoKey]
    : null;

  useEffect(() => {
    if (!pinned) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setPinned(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinned(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [pinned]);

  if (!entry) return null;

  return (
    <span
      ref={wrapRef}
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setPinned((v) => !v);
        }}
        aria-label={`Information about ${entry.title}`}
        aria-expanded={pinned}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-colors cursor-pointer"
      >
        <Info size={13} />
      </button>

      {/* Concise hover tooltip (only when not clicked/pinned) */}
      {hovered && !pinned && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 w-56 rounded-lg bg-slate-900 text-white text-[11px] leading-snug px-2.5 py-1.5 shadow-lg border border-slate-700/80"
        >
          {entry.short}
        </span>
      )}

      {/* Full click explanation popover */}
      {pinned && (
        <div
          role="dialog"
          aria-label={entry.title}
          className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 z-50 w-72 rounded-xl bg-white text-slate-800 border border-slate-200 shadow-xl p-3.5 text-left"
        >
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold text-slate-900">{entry.title}</span>
            <button
              type="button"
              onClick={() => setPinned(false)}
              aria-label="Close explanation"
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded"
            >
              <X size={13} />
            </button>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">{entry.description}</p>
          {entry.example && (
            <div className="mt-2 rounded-lg bg-slate-50 border-l-2 border-emerald-500 px-2.5 py-1.5 text-[11px] text-slate-600">
              {entry.example}
            </div>
          )}
        </div>
      )}
    </span>
  );
}

export function InfoLabel({
  children,
  infoKey,
  info,
  required = false,
  className = '',
}: {
  children: React.ReactNode;
  infoKey?: string;
  info?: string | FieldHelpEntry;
  required?: boolean;
  className?: string;
}) {
  return (
    <label className={`label inline-flex items-center gap-1.5 ${className}`.trim()}>
      <span>
        {children}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      <InfoTooltip infoKey={infoKey} info={info} label={typeof children === 'string' ? children : undefined} />
    </label>
  );
}

export default InfoTooltip;
