'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { CreditCard, Zap, Clock } from 'lucide-react';

interface Subscription {
  _id: string;
  planCode: string;
  status: string;
  startDate: string;
  currentPeriodEnd?: string;
  trialEndDate?: string;
  planId?: { name: string; priceNGN: number; interval: string; features?: Record<string, any> };
}

interface Usage {
  [key: string]: { used: number; limit: number } | undefined;
}

export default function SubscriptionPage() {
  const { activeBusiness } = useBusiness();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeBusiness) return;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [sr, ur] = await Promise.all([
          api.get('/subscriptions/current'),
          api.get('/subscriptions/usage').catch(() => ({ data: { data: null } })),
        ]);
        setSub(sr.data.data);
        setUsage(ur.data.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load subscription');
      } finally {
        setLoading(false);
      }
    })();
  }, [activeBusiness]);

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'bg-green-50 text-green-700',
    TRIAL: 'bg-blue-50 text-blue-700',
    EXPIRED: 'bg-red-50 text-red-700',
    CANCELLED: 'bg-gray-50 text-gray-600',
    PAST_DUE: 'bg-yellow-50 text-yellow-700',
  };

  if (loading) return <div className="text-gray-500 p-6">Loading subscription…</div>;
  if (error) return <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>;
  if (!sub) return <div className="card p-8 text-center text-gray-400">No active subscription found</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription</h1>
        <p className="text-sm text-gray-500 mt-1">Your current plan and usage</p>
      </div>

      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-50 rounded-lg"><CreditCard size={24} className="text-blue-600" /></div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{sub.planId?.name || sub.planCode} Plan</h2>
                <span className={`badge ${STATUS_COLORS[sub.status] || 'bg-gray-50 text-gray-600'}`}>{sub.status}</span>
              </div>
            </div>
            {sub.planId?.priceNGN !== undefined && (
              <p className="text-2xl font-bold text-gray-900 mt-3">
                {formatCurrency(sub.planId.priceNGN, 'NGN')}
                <span className="text-sm font-normal text-gray-500">/{sub.planId.interval?.toLowerCase()}</span>
              </p>
            )}
          </div>
          {sub.currentPeriodEnd && (
            <div className="text-right">
              <div className="flex items-center gap-1.5 text-sm text-gray-500"><Clock size={14} />Renews</div>
              <div className="font-medium text-gray-900 mt-0.5">{formatDate(sub.currentPeriodEnd)}</div>
            </div>
          )}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Started:</span> <span className="font-medium">{formatDate(sub.startDate)}</span></div>
          {sub.trialEndDate && <div><span className="text-gray-500">Trial ends:</span> <span className="font-medium">{formatDate(sub.trialEndDate)}</span></div>}
        </div>
      </div>

      {usage && (
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Zap size={18} className="text-yellow-500" />Usage</h3>
          <div className="space-y-4">
            {Object.entries(usage).map(([key, val]) => {
              if (!val || typeof val !== 'object' || !('used' in val)) return null;
              return (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="capitalize font-medium text-gray-700">{key}</span>
                    <span className="text-gray-500">{val.used} / {val.limit === -1 ? '∞' : val.limit}</span>
                  </div>
                  {val.limit !== -1 && val.limit > 0 && (
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${Math.min(100, Math.round((val.used / val.limit) * 100))}%` }} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
