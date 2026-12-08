'use client';
import { TrendingUp, TrendingDown, Minus, Info } from 'lucide-react';
import { formatCurrency } from '@/lib/format';

export interface KpiItem {
  key: string;
  name: string;
  actual: number;
  previous: number;
  absoluteDifference: number;
  percentageChange: number | null;
  trend: 'up' | 'down' | 'flat';
  currency: string | null;
  unit: string;
  explanation?: string;
  drillDown?: string | null;
}

export function KpiGrid({
  kpis,
  currency,
  onSelectDrillDown,
}: {
  kpis: KpiItem[];
  currency: string;
  onSelectDrillDown?: (key: string, drillDown?: string | null) => void;
}) {
  const formatVal = (val: number, k: KpiItem) => {
    if (k.currency) return formatCurrency(val, k.currency || currency);
    if (k.unit === '%') return `${Number(val || 0).toFixed(2)}%`;
    return Number(val || 0).toLocaleString();
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((k) => {
        const isUp = k.trend === 'up';
        const isDown = k.trend === 'down';
        const badgeClass = isUp
          ? 'bg-emerald-50 text-emerald-700'
          : isDown
            ? 'bg-rose-50 text-rose-700'
            : 'bg-gray-100 text-gray-600';
        const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

        return (
          <div
            key={k.key}
            onClick={() => onSelectDrillDown?.(k.key, k.drillDown)}
            className={`card card-hover p-4 ${onSelectDrillDown ? 'cursor-pointer' : ''}`}
            title={k.explanation || ''}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">
                {k.name}
              </span>
              {k.explanation && (
                <span title={k.explanation} className="text-slate-400 hover:text-[#5145CD] transition-colors shrink-0">
                  <Info size={13} />
                </span>
              )}
            </div>
            <div className="text-xl font-extrabold tracking-tight text-slate-900 mt-2">{formatVal(k.actual, k)}</div>
            <div className="flex items-center justify-between mt-2.5 text-xs">
              <span className="text-slate-500">Prev: {formatVal(k.previous, k)}</span>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}>
                <TrendIcon size={11} />
                {k.percentageChange !== null ? `${k.percentageChange > 0 ? '+' : ''}${k.percentageChange}%` : '—'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
