'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { InfoLabel } from './InfoTooltip';
import type { FieldHelpEntry } from '@/lib/fieldHelp';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectWithInfoProps {
  label?: string;
  infoKey?: string;
  info?: string | FieldHelpEntry;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

/**
 * Accessible enterprise dropdown with contextual field info and inline option descriptions.
 */
export function SelectWithInfo({
  label,
  infoKey,
  info,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  required = false,
  className = '',
}: SelectWithInfoProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      {label && (
        <InfoLabel infoKey={infoKey} info={info} required={required}>
          {label}
        </InfoLabel>
      )}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="input w-full flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className={`truncate ${selected ? 'text-gray-900' : 'text-gray-400'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-50 max-h-64 overflow-y-auto rounded-xl bg-white border border-gray-200 shadow-xl py-1"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                title={opt.description || opt.label}
                className={`w-full text-left px-3 py-2 flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected ? 'bg-emerald-50 text-emerald-900' : 'hover:bg-gray-50 text-gray-800'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold leading-snug">{opt.label}</div>
                  {opt.description && (
                    <div className="text-[11px] text-gray-500 leading-snug mt-0.5">
                      {opt.description}
                    </div>
                  )}
                </div>
                {isSelected && <Check size={14} className="shrink-0 text-emerald-600 mt-0.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default SelectWithInfo;
