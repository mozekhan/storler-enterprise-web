'use client';

import { Store } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';

export function StoreFilterSelect({
  value,
  onChange,
  includeAll = true,
  allLabel = 'All Stores',
  className = '',
}: {
  value: string;
  onChange: (storeId: string) => void;
  includeAll?: boolean;
  allLabel?: string;
  className?: string;
}) {
  const { stores } = useStore();

  if (!stores || stores.length === 0) return null;

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Store
        size={14}
        className="pointer-events-none absolute left-3 text-emerald-600"
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Filter by store"
        className="input h-9 pl-8 pr-7 text-xs font-semibold text-slate-700 w-auto min-w-[155px] cursor-pointer"
      >
        {includeAll && <option value="all">{allLabel}</option>}
        {stores.map((s) => (
          <option key={s._id} value={s._id}>
            {s.name}
            {s.code ? ` (${s.code})` : ''}
          </option>
        ))}
      </select>
    </div>
  );
}

export default StoreFilterSelect;
