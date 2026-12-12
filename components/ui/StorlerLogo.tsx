'use client';

import React from 'react';

export interface StorlerLogoProps {
  /** 'icon' = official dark rounded-square icon; 'symbol' = transparent S mark */
  variant?: 'icon' | 'symbol';
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
  theme?: 'light' | 'dark';
  className?: string;
}

function pickPngSize(size: number): number {
  if (size <= 32) return 64;
  if (size <= 64) return 128;
  if (size <= 128) return 256;
  return 512;
}

export function StorlerLogo({
  variant = 'icon',
  size = 36,
  showWordmark = true,
  subtitle,
  theme = 'dark',
  className = '',
}: StorlerLogoProps) {
  const pngSize = pickPngSize(size);
  const src =
    variant === 'symbol'
      ? `/storler-brand-assets/png/storler-symbol-${pngSize}.png`
      : `/storler-brand-assets/png/storler-icon-${pngSize}.png`;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`.trim()}>
      <img
        src={src}
        alt="Storler logo"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`object-contain shrink-0 ${variant === 'icon' ? 'rounded-[22%]' : ''}`}
      />
      {showWordmark && (
        <span className="leading-none">
          <span
            className={`block font-extrabold tracking-tight ${
              size >= 44 ? 'text-xl' : 'text-base'
            } ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
          >
            Storler
          </span>
          {subtitle && (
            <span
              className={`block text-[9px] font-semibold uppercase tracking-widest mt-0.5 ${
                theme === 'dark' ? 'text-emerald-300/80' : 'text-gray-500'
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export default StorlerLogo;
