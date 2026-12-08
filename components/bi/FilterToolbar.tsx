'use client';
import { Calendar, Download, RefreshCw, BookmarkPlus } from 'lucide-react';
import { StoreItem } from '@/lib/StoreContext';

export interface BiFilterState {
  period: string;
  startDate: string;
  endDate: string;
  compare: string;
  storeId: string;
  groupBy: string;
}

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'last_week', label: 'Last Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'this_year', label: 'This Year' },
  { value: 'last_year', label: 'Last Year' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'custom', label: 'Custom Range' },
];

export function FilterToolbar({
  filters,
  onChange,
  stores,
  loading,
  exporting,
  onRefresh,
  onExport,
  onSaveReport,
}: {
  filters: BiFilterState;
  onChange: (next: BiFilterState) => void;
  stores: StoreItem[];
  loading: boolean;
  exporting: boolean;
  onRefresh: () => void;
  onExport: (format: 'PDF' | 'XLSX' | 'CSV') => void;
  onSaveReport?: () => void;
}) {
  return (
    <div className="card p-4 flex flex-wrap items-end gap-3">
      <div>
        <label className="label">Period</label>
        <select
          className="input w-40"
          value={filters.period}
          onChange={(e) => {
            const period = e.target.value;
            onChange({
              ...filters,
              period,
              ...(period !== 'custom' ? { startDate: '', endDate: '' } : {}),
            });
          }}
        >
          {PERIOD_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {filters.period === 'custom' && (
        <>
          <div>
            <label className="label">Start Date</label>
            <input
              type="date"
              className="input w-auto"
              value={filters.startDate}
              onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="label">End Date</label>
            <input
              type="date"
              className="input w-auto"
              value={filters.endDate}
              onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            />
          </div>
        </>
      )}

      <div>
        <label className="label">Compare</label>
        <select
          className="input w-36"
          value={filters.compare}
          onChange={(e) => onChange({ ...filters, compare: e.target.value })}
        >
          <option value="previous">Prev Period</option>
          <option value="last_year">Last Year</option>
          <option value="none">No Compare</option>
        </select>
      </div>

      <div>
        <label className="label">Branch / Store</label>
        <select
          className="input w-44"
          value={filters.storeId}
          onChange={(e) => onChange({ ...filters, storeId: e.target.value })}
        >
          <option value="all">All Stores (Consolidated)</option>
          {stores.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Group By</label>
        <select
          className="input w-28"
          value={filters.groupBy}
          onChange={(e) => onChange({ ...filters, groupBy: e.target.value })}
        >
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="quarter">Quarter</option>
        </select>
      </div>

      <button onClick={onRefresh} disabled={loading} className="btn-primary">
        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        {loading ? 'Loading…' : 'Apply'}
      </button>

      <div className="ml-auto flex flex-wrap gap-2">
        {onSaveReport && (
          <button onClick={onSaveReport} className="btn-outline-primary" title="Save current report view">
            <BookmarkPlus size={15} />
            Save View
          </button>
        )}
        <button onClick={() => onExport('PDF')} disabled={exporting} className="btn-info">
          <Download size={14} /> PDF
        </button>
        <button onClick={() => onExport('XLSX')} disabled={exporting} className="btn-success">
          <Download size={14} /> XLSX
        </button>
        <button onClick={() => onExport('CSV')} disabled={exporting} className="btn-secondary">
          <Download size={14} /> CSV
        </button>
      </div>
    </div>
  );
}
