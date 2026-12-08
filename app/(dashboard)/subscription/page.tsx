'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import { formatCurrency, formatDate } from '@/lib/format';
import { CreditCard, Zap, Clock, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';

export default function SubscriptionPage() {
  const { activeBusiness } = useBusiness();
  const { subscription, plan, usage, loading, error, refresh } = useSubscription();
  const [usageDetails, setUsageDetails] = useState<Record<string, { current: number; limit: number }>>({});
  const [history, setHistory] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!activeBusiness) return;
    Promise.all([
      api.get('/subscriptions/usage').catch(() => ({ data: { data: {} } })),
      api.get('/subscriptions/history').catch(() => ({ data: { data: { transactions: [] } } })),
    ]).then(([ur, hr]) => {
      setUsageDetails(ur.data?.data || {});
      setHistory(hr.data?.data?.transactions || []);
    });
  }, [activeBusiness, subscription?._id]);

  async function handleRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: 'bg-green-50 text-green-700',
    TRIAL: 'bg-blue-50 text-blue-700',
    EXPIRED: 'bg-red-50 text-red-700',
    CANCELLED: 'bg-gray-50 text-gray-600',
    PAST_DUE: 'bg-yellow-50 text-yellow-700',
  };

  if (loading) return <div className="text-gray-500 p-6">Loading subscription…</div>;
  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-center justify-between">
        <span>{error}</span>
        <button onClick={handleRefresh} className="btn-secondary text-xs">Retry</button>
      </div>
    );
  }
  if (!subscription || !plan) {
    return <div className="card p-8 text-center text-gray-400">No active subscription found</div>;
  }

  const enabledFeatures = Object.entries(plan.features || {}).filter(([, val]) => val === true);
  const limitKeys = Object.keys(plan.limits || {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Subscription & Entitlements</h1>
          <p className="text-sm text-gray-500 mt-1">Current plan, active features, and resource usage</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="btn-secondary text-xs">
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Sync Status
        </button>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-50 rounded-lg"><CreditCard size={24} className="text-blue-600" /></div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{plan.name || plan.code}</h2>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className={`badge ${STATUS_COLORS[subscription.status] || 'bg-gray-50 text-gray-600'}`}>
                    {subscription.status}
                  </span>
                  <span className="badge bg-indigo-50 text-indigo-700">
                    {subscription.provider === 'MANUAL' ? 'Platform Issued (Manual Grant)' : subscription.provider}
                  </span>
                </div>
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900 mt-3">
              {formatCurrency(plan.priceNGN, 'NGN')}
              <span className="text-sm font-normal text-gray-500">/{(plan.interval || 'MONTHLY').toLowerCase()}</span>
            </p>
          </div>
          {subscription.currentPeriodEnd && (
            <div className="text-right">
              <div className="flex items-center gap-1.5 text-sm text-gray-500 justify-end">
                <Clock size={14} /> {subscription.autoRenew ? 'Renews' : 'Expires'}
              </div>
              <div className="font-medium text-gray-900 mt-0.5">{formatDate(subscription.currentPeriodEnd)}</div>
            </div>
          )}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Period Started:</span>{' '}
            <span className="font-medium">{formatDate(subscription.currentPeriodStart || subscription.createdAt)}</span>
          </div>
          {subscription.trialEnd && (
            <div>
              <span className="text-gray-500">Trial Ends:</span>{' '}
              <span className="font-medium">{formatDate(subscription.trialEnd)}</span>
            </div>
          )}
          <div>
            <span className="text-gray-500">Plan Code:</span>{' '}
            <span className="font-mono font-medium">{plan.code}</span>
          </div>
        </div>
      </div>

      {/* Enabled Features */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <ShieldCheck size={18} className="text-emerald-600" /> Active Features ({enabledFeatures.length})
        </h3>
        {enabledFeatures.length === 0 ? (
          <p className="text-sm text-gray-500">Standard POS & store management included.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {enabledFeatures.map(([key]) => (
              <div key={key} className="flex items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
                <span>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Usage Bars */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Zap size={18} className="text-yellow-500" /> Plan Limits & Usage
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {limitKeys.map((key) => {
            const detail = usageDetails[key];
            const current = detail?.current ?? usage?.[key] ?? 0;
            const limit = detail?.limit ?? plan.limits?.[key] ?? 0;
            return (
              <div key={key} className="border border-gray-100 rounded-lg p-3">
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-gray-700">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                  </span>
                  <span className="text-gray-600 font-semibold">{current} / {limit === -1 ? '∞' : limit}</span>
                </div>
                {limit !== -1 && limit > 0 && (
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.round((current / limit) * 100))}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* History */}
      {history.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 font-semibold text-gray-900">Subscription Events</div>
          <div className="divide-y divide-gray-100">
            {history.slice(0, 10).map((item) => (
              <div key={item._id} className="px-6 py-3 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-gray-900">{item.eventType}</span>
                  <span className="text-gray-500 ml-2 text-xs">({item.provider})</span>
                </div>
                <span className="text-gray-500 text-xs">{formatDate(item.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
