'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useBusiness } from '@/lib/BusinessContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import { StoreFilterSelect } from '@/components/dashboard/StoreFilterSelect';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import {
  TrendingUp,
  DollarSign,
  Package,
  Store,
  Users,
  AlertTriangle,
  ShoppingBag,
  Calendar,
  Sparkles,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface OverviewData {
  revenue: { total: number; tax: number; discount: number; averageOrderValue: number };
  expenses: { total: number };
  profit: { gross: number };
  transactions: { total: number };
  inventory: { totalItems: number; lowStockCount: number; outOfStockCount: number };
  counts: { products: number; stores: number; staff: number };
}

export default function OverviewPage() {
  const { activeBusiness } = useBusiness();
  const { isEnterprise, loading: subLoading, plan } = useSubscription();
  const [data, setData] = useState<OverviewData | null>(null);
  const [chart, setChart] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [storeFilter, setStoreFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbiddenInfo, setForbiddenInfo] = useState<{ code?: string; message?: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    setForbiddenInfo(null);
    try {
      const params = {
        ...(dateRange.startDate && { startDate: dateRange.startDate }),
        ...(dateRange.endDate && { endDate: dateRange.endDate }),
        ...(storeFilter && storeFilter !== 'all' ? { storeId: storeFilter } : {}),
      };
      const [overviewRes, chartRes, topRes, storesRes] = await Promise.all([
        api.get('/enterprise/overview', { params }),
        api.get('/enterprise/revenue-chart', { params: { ...params, groupBy: 'day' } }),
        api.get('/enterprise/top-products', { params: { ...params, limit: 10 } }),
        api.get('/enterprise/stores-comparison', { params }),
      ]);
      setData(overviewRes.data.data);
      setChart(chartRes.data.data || []);
      setTopProducts(topRes.data.data || []);
      setStores(storesRes.data.data || []);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setForbiddenInfo({
          code: err.response?.data?.code || err.response?.data?.error,
          message: err.response?.data?.message,
        });
        setData(null);
      } else {
        setError(err.response?.data?.message || 'Failed to load overview data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeBusiness && !subLoading) {
      if (isEnterprise) {
        load();
      } else {
        setLoading(false);
        setForbiddenInfo({
          code: 'FEATURE_NOT_INCLUDED',
          message: `Your current plan (${plan?.name || 'Free'}) does not include the Enterprise Dashboard.`,
        });
      }
    }
  }, [activeBusiness, subLoading, isEnterprise, storeFilter]);

  const currency = activeBusiness?.currency || 'NGN';

  return (
    <div className="space-y-6">
      {/* Primary Executive Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5145CD] via-[#4F46E5] to-[#6366F1] p-5 lg:p-6 text-white shadow-lg shadow-indigo-900/15">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-indigo-100 backdrop-blur-xs">
              <Sparkles size={12} />
              Enterprise Command Center
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">
              Executive Overview
            </h1>
            <p className="mt-1 text-xs text-indigo-100/90 flex items-center gap-2">
              <Calendar size={13} />
              {activeBusiness?.name} ·{' '}
              {new Date().toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} />
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) =>
                setDateRange({ ...dateRange, startDate: e.target.value })
              }
              className="rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-medium text-white placeholder:text-indigo-200 outline-none backdrop-blur-xs focus:border-white focus:bg-white/20"
            />
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) =>
                setDateRange({ ...dateRange, endDate: e.target.value })
              }
              className="rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-medium text-white placeholder:text-indigo-200 outline-none backdrop-blur-xs focus:border-white focus:bg-white/20"
            />
            <button
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#4338CA] shadow-sm transition-all hover:bg-indigo-50 hover:-translate-y-0.5 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Apply
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : error ? (
        <div className="card p-8 text-center space-y-3">
          <p className="text-rose-600 text-sm font-medium">{error}</p>
          <button onClick={load} className="btn-primary">
            Retry
          </button>
        </div>
      ) : forbiddenInfo || !data ? (
        <div className="card p-12 text-center space-y-3">
          <AlertTriangle size={44} className="mx-auto text-amber-500 mb-2" />
          <h2 className="text-lg font-bold text-slate-900">
            {forbiddenInfo?.code === 'MISSING_PERMISSION' ||
            forbiddenInfo?.code === 'BUSINESS_ACCESS_DENIED'
              ? 'Access Restricted'
              : 'Enterprise Dashboard'}
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {forbiddenInfo?.message ||
              'Your current plan does not include the Enterprise Dashboard. Upgrade to access consolidated analytics.'}
          </p>
          <div className="pt-2">
            <Link href="/subscription" className="btn-primary">
              View Subscription
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              icon={DollarSign}
              label="Total Revenue"
              value={formatCurrency(data.revenue.total, currency)}
              accent="text-emerald-600 bg-emerald-50 ring-emerald-100"
            />
            <KpiCard
              icon={ShoppingBag}
              label="Transactions"
              value={data.transactions.total.toLocaleString()}
              accent="text-sky-600 bg-sky-50 ring-sky-100"
            />
            <KpiCard
              icon={TrendingUp}
              label="Avg Order Value"
              value={formatCurrency(data.revenue.averageOrderValue, currency)}
              accent="text-indigo-600 bg-indigo-50 ring-indigo-100"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Low Stock Items"
              value={data.inventory.lowStockCount.toLocaleString()}
              accent="text-amber-600 bg-amber-50 ring-amber-100"
            />
            <KpiCard
              icon={Store}
              label="Active Stores"
              value={data.counts.stores.toLocaleString()}
              accent="text-violet-600 bg-violet-50 ring-violet-100"
            />
            <KpiCard
              icon={Package}
              label="Products"
              value={data.counts.products.toLocaleString()}
              accent="text-teal-600 bg-teal-50 ring-teal-100"
            />
            <KpiCard
              icon={Users}
              label="Team Members"
              value={data.counts.staff.toLocaleString()}
              accent="text-pink-600 bg-pink-50 ring-pink-100"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Out of Stock"
              value={data.inventory.outOfStockCount.toLocaleString()}
              accent="text-rose-600 bg-rose-50 ring-rose-100"
            />
          </div>

          {/* Charts + Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Revenue Trend</h2>
                  <p className="text-xs text-slate-500">Daily revenue performance</p>
                </div>
                <Link href="/reports" className="btn-outline-primary text-xs py-1.5 px-3">
                  Full BI
                  <ArrowUpRight size={13} />
                </Link>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart
                  data={chart.map((d) => ({
                    date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
                    revenue: d.revenue,
                  }))}
                >
                  <defs>
                    <linearGradient id="storlerRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#5145CD" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#5145CD" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="date" fontSize={11} stroke="#94A3B8" />
                  <YAxis fontSize={11} stroke="#94A3B8" />
                  <Tooltip
                    formatter={(v) => formatCurrency(Number(v), currency)}
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#5145CD"
                    strokeWidth={2.5}
                    fill="url(#storlerRevGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Top Products</h2>
                  <p className="text-xs text-slate-500">Ranked by revenue</p>
                </div>
                <Link href="/products" className="text-xs font-semibold text-[#5145CD] hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-2.5">
                {topProducts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No product sales yet.</p>
                ) : (
                  topProducts.map((p, i) => (
                    <div
                      key={p._id}
                      className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 transition hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-bold text-[#5145CD]">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{p.sku}</div>
                        </div>
                      </div>
                      <div className="text-xs font-bold text-slate-900 shrink-0">
                        {formatCurrency(p.revenue, currency)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Store Comparison */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Store Performance</h2>
                <p className="text-xs text-slate-500">Consolidated comparison across branches</p>
              </div>
              <Link href="/stores" className="btn-secondary text-xs py-1.5 px-3">
                Manage Stores
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200/80">
                    <th className="table-header">Store</th>
                    <th className="table-header">Code</th>
                    <th className="table-header text-right">Revenue</th>
                    <th className="table-header text-right">Transactions</th>
                    <th className="table-header text-right">Avg Order</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((s) => (
                    <tr
                      key={s.storeId}
                      className="border-b border-slate-100 last:border-0 transition-colors hover:bg-indigo-50/40"
                    >
                      <td className="table-cell font-semibold text-slate-900">
                        {s.storeName}
                      </td>
                      <td className="table-cell">
                        <span className="badge bg-slate-100 text-slate-600">
                          {s.storeCode}
                        </span>
                      </td>
                      <td className="table-cell text-right font-bold text-emerald-700">
                        {formatCurrency(s.revenue, currency)}
                      </td>
                      <td className="table-cell text-right font-medium">
                        {s.transactions}
                      </td>
                      <td className="table-cell text-right text-slate-600">
                        {formatCurrency(s.averageOrderValue, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: any;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="card card-hover p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </div>
          <div className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 truncate">
            {value}
          </div>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${accent}`}
        >
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}
