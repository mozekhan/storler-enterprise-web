'use client';

import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';

export type ActionButtonVariant =
  | 'view'
  | 'edit'
  | 'activate'
  | 'deactivate'
  | 'delete'
  | 'neutral';

export type ActionButtonSize = 'sm' | 'md';

const VARIANT_CLASSES: Record<ActionButtonVariant, string> = {
  view: 'bg-indigo-50 text-indigo-600 border-indigo-200/80 hover:bg-indigo-100 hover:text-indigo-700 hover:border-indigo-300 focus:ring-indigo-500',
  edit: 'bg-blue-50 text-blue-600 border-blue-200/80 hover:bg-blue-100 hover:text-blue-700 hover:border-blue-300 focus:ring-blue-500',
  activate:
    'bg-emerald-50 text-emerald-600 border-emerald-200/80 hover:bg-emerald-100 hover:text-emerald-700 hover:border-emerald-300 focus:ring-emerald-500',
  deactivate:
    'bg-amber-50 text-amber-600 border-amber-200/80 hover:bg-amber-100 hover:text-amber-700 hover:border-amber-300 focus:ring-amber-500',
  delete:
    'bg-red-50 text-red-600 border-red-200/80 hover:bg-red-100 hover:text-red-700 hover:border-red-300 focus:ring-red-500',
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200/80 hover:bg-slate-200 hover:text-slate-900 hover:border-slate-300 focus:ring-slate-400',
};

const SIZE_CLASSES: Record<ActionButtonSize, string> = {
  sm: 'min-w-[32px] min-h-[32px] w-8 h-8 max-sm:w-9 max-sm:h-9 p-1.5 rounded-lg [&_svg]:w-[15px] [&_svg]:h-[15px]',
  md: 'min-w-[36px] min-h-[36px] w-9 h-9 p-2 rounded-lg [&_svg]:w-[16px] [&_svg]:h-[16px]',
};

const BASE_CLASS =
  'inline-flex items-center justify-center shrink-0 border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-95';

export interface ActionButtonProps {
  variant: ActionButtonVariant;
  size?: ActionButtonSize;
  title: string;
  ariaLabel?: string;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function ActionButton({
  variant,
  size = 'sm',
  title,
  ariaLabel,
  href,
  onClick,
  disabled = false,
  loading = false,
  className = '',
  children,
}: ActionButtonProps) {
  const classes = `${BASE_CLASS} ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`.trim();

  if (href && !disabled && !loading) {
    return (
      <Link
        href={href}
        title={title}
        aria-label={ariaLabel || title}
        className={classes}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel || title}
      onClick={onClick}
      disabled={disabled || loading}
      className={classes}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : children}
    </button>
  );
}

export function ActionButtonGroup({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
