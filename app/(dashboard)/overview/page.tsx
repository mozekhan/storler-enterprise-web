'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { TrendingUp, DollarSign, Package, Store, Users, AlertTriangle, ShoppingBag } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
  const [data, setData] = useState<OverviewData | null>(null);
  const [chart, setChart] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    try {
      const params = {
        ...(dateRange.startDate && { startDate: dateRange.startDate }),
        ...(dateRange.endDate && { endDate: dateRange.endDate }),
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
        setForbidden(true);
        setData(null);
      } else {
        setError(err.response?.data?.message || 'Failed to load overview data');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness]);

  const currency = activeBusiness?.currency || 'NGN';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Executive Overview</h1>
          <p className="text-sm text-gray-500 mt-1">
            {activeBusiness?.name} — {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
            className="input w-auto"
          />
          <input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
            className="input w-auto"
          />
          <button onClick={load} className="btn-primary">Apply</button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card h-28 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="card p-8 text-center space-y-3">
          <p className="text-red-600 text-sm">{error}</p>
          <button onClick={load} className="btn-secondary">Retry</button>
        </div>
      ) : forbidden || !data ? (
        <div className="card p-12 text-center">
          <AlertTriangle size={48} className="mx-auto text-gray-300 mb-4" />
          <h2 className="text-lg font-semibold text-gray-900">Enterprise Dashboard</h2>
          <p className="text-sm text-gray-500 mt-2">
            Your current plan does not include the Enterprise Dashboard. Upgrade to access consolidated analytics.
          </p>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              icon={DollarSign}
              label="Total Revenue"
              value={formatCurrency(data.revenue.total, currency)}
              accent="text-green-600 bg-green-50"
            />
            <KpiCard
              icon={ShoppingBag}
              label="Transactions"
              value={data.transactions.total.toLocaleString()}
              accent="text-blue-600 bg-blue-50"
            />
            <KpiCard
              icon={TrendingUp}
              label="Avg Order Value"
              value={formatCurrency(data.revenue.averageOrderValue, currency)}
              accent="text-purple-600 bg-purple-50"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Low Stock Items"
              value={data.inventory.lowStockCount.toLocaleString()}
              accent="text-amber-600 bg-amber-50"
            />
            <KpiCard
              icon={Store}
              label="Stores"
              value={data.counts.stores.toLocaleString()}
              accent="text-indigo-600 bg-indigo-50"
            />
            <KpiCard
              icon={Package}
              label="Products"
              value={data.counts.products.toLocaleString()}
              accent="text-teal-600 bg-teal-50"
            />
            <KpiCard
              icon={Users}
              label="Staff"
              value={data.counts.staff.toLocaleString()}
              accent="text-rose-600 bg-rose-50"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Out of Stock"
              value={data.inventory.outOfStockCount.toLocaleString()}
              accent="text-red-600 bg-red-50"
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card p-6 lg:col-span-2">
              <h2 className="text-lg font-semibold mb-4">Revenue Trend</h2>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chart.map((d) => ({
                  date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
                  revenue: d.revenue,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Line type="monotone" dataKey="revenue" stroke="#7d36ef" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Top Products</h2>
              <div className="space-y-3">
                {topProducts.map((p, i) => (
                  <div key={p._id} className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.sku}</div>
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      {formatCurrency(p.revenue, currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Store Comparison */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Store Performance</h2>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="table-header">Store</th>
                  <th className="table-header">Code</th>
                  <th className="table-header text-right">Revenue</th>
                  <th className="table-header text-right">Transactions</th>
                  <th className="table-header text-right">Avg Order</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => (
                  <tr key={s.storeId} className="border-b border-gray-100 last:border-0">
                    <td className="table-cell font-medium">{s.storeName}</td>
                    <td className="table-cell text-gray-500">{s.storeCode}</td>
                    <td className="table-cell text-right">{formatCurrency(s.revenue, currency)}</td>
                    <td className="table-cell text-right">{s.transactions}</td>
                    <td className="table-cell text-right">{formatCurrency(s.averageOrderValue, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string; accent: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`rounded-lg p-2 ${accent}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}