'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import { StoreFilterSelect } from '@/components/dashboard/StoreFilterSelect';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { DollarSign, TrendingDown, TrendingUp, Receipt } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const CHART_COLORS = ['#7d36ef', '#22C55E', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6'];

export default function FinancialsPage() {
  const { activeBusiness } = useBusiness();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [storeFilter, setStoreFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        ...(dateRange.startDate && { startDate: dateRange.startDate }),
        ...(dateRange.endDate && { endDate: dateRange.endDate }),
        ...(storeFilter && storeFilter !== 'all' ? { storeId: storeFilter } : {}),
      };
      const res = await api.get('/enterprise/consolidated-financials', { params });
      setData(res.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load financials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, storeFilter]);

  const currency = activeBusiness?.currency || 'NGN';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financials</h1>
          <p className="text-sm text-gray-500 mt-1">Consolidated across all stores</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} />
          <input type="date" value={dateRange.startDate} onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })} className="input w-auto" />
          <input type="date" value={dateRange.endDate} onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })} className="input w-auto" />
          <button onClick={load} className="btn-primary">Apply</button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse" />)}
        </div>
      ) : error ? (
        <div className="card p-6 text-center space-y-3">
          <p className="text-red-600 text-sm">{error}</p>
          <button onClick={load} className="btn-secondary">Retry</button>
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Metric icon={DollarSign} label="Total Revenue" value={formatCurrency(data.summary.totalRevenue, currency)} />
            <Metric icon={TrendingDown} label="Total Tax" value={formatCurrency(data.summary.totalTax, currency)} />
            <Metric icon={Receipt} label="Refunds" value={formatCurrency(data.refunds.totalRefunded, currency)} />
            <Metric icon={TrendingUp} label="Transactions" value={data.summary.transactionCount.toLocaleString()} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Revenue Over Time</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data.timeSeries.map((d: any) => ({
                  date: `${d._id.month}/${d._id.day}`,
                  revenue: d.revenue,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Bar dataKey="revenue" fill="#7d36ef" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-4">Payment Methods</h2>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={data.paymentBreakdown.map((p: any) => ({ name: p._id, value: p.total }))}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {data.paymentBreakdown.map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Payment Breakdown</h2>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="table-header">Method</th>
                  <th className="table-header text-right">Transactions</th>
                  <th className="table-header text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.paymentBreakdown.map((p: any) => (
                  <tr key={p._id} className="border-b border-gray-100 last:border-0">
                    <td className="table-cell font-medium">{p._id}</td>
                    <td className="table-cell text-right">{p.count}</td>
                    <td className="table-cell text-right">{formatCurrency(p.total, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className="rounded-lg bg-gray-100 p-2 text-gray-600">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}