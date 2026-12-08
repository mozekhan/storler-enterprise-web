'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import { reportService, ReportFilterParams } from '@/lib/reportService';
import { formatCurrency } from '@/lib/format';
import { KpiGrid } from '@/components/bi/KpiGrid';
import { FilterToolbar, BiFilterState } from '@/components/bi/FilterToolbar';
import { AiAssistantPanel } from '@/components/bi/AiAssistantPanel';
import {
  LayoutDashboard,
  HeartPulse,
  TrendingUp,
  FileSpreadsheet,
  Wallet,
  Scale,
  Receipt,
  Layers,
  Package,
  Users,
  UserCheck,
  Store,
  Truck,
  CreditCard,
  Clock,
  RotateCcw,
  Landmark,
  Target,
  Activity,
  ShieldAlert,
  LineChart as LineChartIcon,
  Sparkles,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#7c3aed', '#06b6d4', '#ec4899'];

type ModuleKey =
  | 'overview'
  | 'health'
  | 'sales'
  | 'profit_loss'
  | 'cash_flow'
  | 'balance_sheet'
  | 'expenses'
  | 'inventory'
  | 'products'
  | 'customers'
  | 'employees'
  | 'stores'
  | 'purchases'
  | 'payments'
  | 'credit'
  | 'returns'
  | 'tax'
  | 'budgets'
  | 'operations'
  | 'audit'
  | 'forecast'
  | 'reconciliation'
  | 'saved'
  | 'ai';

const BI_NAV: { key: ModuleKey; label: string; icon: any; exportType: string }[] = [
  { key: 'overview', label: 'Executive Overview', icon: LayoutDashboard, exportType: 'overview' },
  { key: 'health', label: 'Business Health', icon: HeartPulse, exportType: 'overview' },
  { key: 'sales', label: 'Sales Performance', icon: TrendingUp, exportType: 'sales' },
  { key: 'profit_loss', label: 'Profit & Loss', icon: FileSpreadsheet, exportType: 'profit_loss' },
  { key: 'cash_flow', label: 'Cash Flow', icon: Wallet, exportType: 'cash_flow' },
  { key: 'balance_sheet', label: 'Balance Sheet', icon: Scale, exportType: 'balance_sheet' },
  { key: 'expenses', label: 'Expenses', icon: Receipt, exportType: 'expenses' },
  { key: 'inventory', label: 'Inventory & Ageing', icon: Layers, exportType: 'inventory' },
  { key: 'products', label: 'Products & ABC/XYZ', icon: Package, exportType: 'products' },
  { key: 'customers', label: 'Customers & CLV', icon: Users, exportType: 'customers' },
  { key: 'employees', label: 'Employees', icon: UserCheck, exportType: 'employees' },
  { key: 'stores', label: 'Branch Comparison', icon: Store, exportType: 'stores' },
  { key: 'purchases', label: 'Purchases & Suppliers', icon: Truck, exportType: 'purchases' },
  { key: 'payments', label: 'Payments', icon: CreditCard, exportType: 'payments' },
  { key: 'credit', label: 'Credit & Debt', icon: Clock, exportType: 'credit' },
  { key: 'returns', label: 'Returns & Refunds', icon: RotateCcw, exportType: 'overview' },
  { key: 'tax', label: 'Tax Summary', icon: Landmark, exportType: 'tax' },
  { key: 'budgets', label: 'Budgets vs Actual', icon: Target, exportType: 'overview' },
  { key: 'operations', label: 'Operations & SLA', icon: Activity, exportType: 'overview' },
  { key: 'audit', label: 'Audit & Risk', icon: ShieldAlert, exportType: 'audit' },
  { key: 'forecast', label: 'Forecasting', icon: LineChartIcon, exportType: 'overview' },
  { key: 'reconciliation', label: 'Reconciliation', icon: CheckCircle2, exportType: 'overview' },
  { key: 'saved', label: 'Saved & Schedules', icon: Bookmark, exportType: 'overview' },
  { key: 'ai', label: 'AI Business Adviser', icon: Sparkles, exportType: 'overview' },
];

export default function BusinessIntelligenceCenterPage() {
  const { activeBusiness } = useBusiness();
  const { stores } = useStore();
  const { hasFeature, plan } = useSubscription();
  const [activeModule, setActiveModule] = useState<ModuleKey>('overview');
  const [filters, setFilters] = useState<BiFilterState>({
    period: 'this_month',
    startDate: '',
    endDate: '',
    compare: 'previous',
    storeId: 'all',
    groupBy: 'day',
  });
  const [salesDimension, setSalesDimension] = useState('product');
  const [data, setData] = useState<any>(null);
  const [extraData, setExtraData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [restrictedInfo, setRestrictedInfo] = useState<{ code?: string; message?: string } | null>(null);

  const currency = data?.currency || activeBusiness?.currency || 'NGN';

  const buildParams = useCallback((): ReportFilterParams => {
    const p: ReportFilterParams = {
      period: filters.period,
      compare: filters.compare,
      groupBy: filters.groupBy,
      storeId: filters.storeId,
    };
    if (filters.period === 'custom') {
      if (filters.startDate) p.startDate = filters.startDate;
      if (filters.endDate) p.endDate = filters.endDate;
    }
    return p;
  }, [filters]);

  const loadModule = useCallback(async () => {
    if (!activeBusiness || activeModule === 'ai') return;
    setLoading(true);
    setError('');
    setRestrictedInfo(null);
    setData(null);
    setExtraData(null);
    const params = buildParams();

    try {
      switch (activeModule) {
        case 'overview':
          setData(await reportService.getOverview(params));
          break;
        case 'health':
          setData(await reportService.getBusinessHealth(params));
          break;
        case 'sales': {
          const [summary, trends, breakdown, transactions, intelligence] = await Promise.all([
            reportService.getSalesSummary(params),
            reportService.getSalesTrends(params),
            reportService.getSalesBreakdown({ ...params, dimension: salesDimension }),
            reportService.getSalesTransactions({ ...params, limit: 25 }),
            reportService.getSalesIntelligence(params),
          ]);
          setData(summary);
          setExtraData({ trends, breakdown, transactions, intelligence });
          break;
        }
        case 'profit_loss':
          setData(await reportService.getProfitLoss(params));
          break;
        case 'cash_flow':
          setData(await reportService.getCashFlow(params));
          break;
        case 'balance_sheet':
          setData(await reportService.getBalanceSheet(params));
          break;
        case 'expenses':
          setData(await reportService.getExpenses(params));
          break;
        case 'inventory': {
          const [summary, valuation, turnover, reorder, ageing, movements] = await Promise.all([
            reportService.getInventorySummary(params),
            reportService.getInventoryValuation({ ...params, limit: 50 }),
            reportService.getInventoryTurnover(params),
            reportService.getInventoryReorder(params),
            reportService.getInventoryAgeing(params),
            reportService.getInventoryMovements({ ...params, limit: 30 }),
          ]);
          setData(summary);
          setExtraData({ valuation, turnover, reorder, ageing, movements });
          break;
        }
        case 'products': {
          const [perf, abc] = await Promise.all([
            reportService.getProductPerformance(params),
            reportService.getAbcXyz(params),
          ]);
          setData(perf);
          setExtraData({ abc });
          break;
        }
        case 'customers': {
          const [summary, retention] = await Promise.all([
            reportService.getCustomersSummary(params),
            reportService.getCustomerRetention(params),
          ]);
          setData(summary);
          setExtraData({ retention });
          break;
        }
        case 'employees':
          setData(await reportService.getEmployeePerformance(params));
          break;
        case 'stores':
          setData(await reportService.getStoresComparison(params));
          break;
        case 'purchases':
          setData(await reportService.getPurchasesSummary(params));
          break;
        case 'payments':
          setData(await reportService.getPaymentsSummary(params));
          break;
        case 'credit':
          setData(await reportService.getCreditSummary(params));
          break;
        case 'returns':
          setData(await reportService.getReturnsSummary(params));
          break;
        case 'tax':
          setData(await reportService.getTaxSummary(params));
          break;
        case 'budgets':
          setData(await reportService.getBudgets(params));
          break;
        case 'operations':
          setData(await reportService.getOperations(params));
          break;
        case 'audit':
          setData(await reportService.getAudit(params));
          break;
        case 'forecast':
          setData(await reportService.getForecast({ ...params, horizonDays: 30 }));
          break;
        case 'reconciliation':
          setData(await reportService.getReconciliation(params));
          break;
        case 'saved': {
          const [savedRes, schedRes] = await Promise.all([
            reportService.getSavedReports(),
            reportService.getSchedules(),
          ]);
          setData({ savedReports: savedRes.savedReports || [], schedules: schedRes.schedules || [] });
          break;
        }
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        setRestrictedInfo({
          code: err.response?.data?.code || err.response?.data?.error,
          message: err.response?.data?.message,
        });
      } else {
        setError(err.response?.data?.message || 'Failed to load BI report');
      }
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, activeModule, buildParams, salesDimension]);

  useEffect(() => {
    loadModule();
  }, [loadModule]);

  const handleExport = async (format: 'PDF' | 'XLSX' | 'CSV') => {
    const meta = BI_NAV.find((n) => n.key === activeModule);
    const reportType = meta?.exportType || 'overview';
    setExporting(true);
    try {
      const blob = await reportService.downloadExport(reportType, format, buildParams());
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `storler_${reportType}_${new Date().toISOString().slice(0, 10)}.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.message || `Export (${format}) failed`);
    } finally {
      setExporting(false);
    }
  };

  const handleSaveView = async () => {
    const name = window.prompt('Name this saved report view:');
    if (!name) return;
    try {
      await reportService.saveReport({
        name,
        reportType: activeModule,
        filters: buildParams(),
      });
      if (activeModule === 'saved') loadModule();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save report');
    }
  };

  const currentNav = BI_NAV.find((n) => n.key === activeModule);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Business Intelligence Centre</h1>
        <p className="text-sm text-gray-500 mt-1">
          {activeBusiness?.name} · Real-time multi-store financial, inventory, customer, and AI analytics ({currency})
        </p>
      </div>

      <FilterToolbar
        filters={filters}
        onChange={setFilters}
        stores={stores}
        loading={loading}
        exporting={exporting}
        onRefresh={loadModule}
        onExport={handleExport}
        onSaveReport={handleSaveView}
      />

      <div className="flex flex-col md:flex-row gap-4 items-start">
        {/* Independent Vertical-Scrolling BI Centre Sidebar — exact fit to longest menu label */}
        <aside className="w-full md:w-fit shrink-0 md:sticky md:top-20">
          <div className="card w-full md:w-fit p-1.5 flex md:flex-col gap-0.5 overflow-x-auto md:overflow-x-visible md:overflow-y-auto md:max-h-[calc(100vh-7.5rem)]">
            {BI_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeModule === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveModule(item.key)}
                  className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-all duration-150 text-left cursor-pointer ${
                    active
                      ? 'bg-[#5145CD] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-indigo-50/70 hover:text-[#4338CA]'
                  }`}
                >
                  <Icon size={13} className="shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          {activeModule === 'ai' ? (
            <AiAssistantPanel params={buildParams()} />
          ) : loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="card h-24 animate-pulse" />
                ))}
              </div>
              <div className="card h-72 animate-pulse" />
            </div>
          ) : restrictedInfo ? (
            <div className="card p-10 text-center space-y-2">
              <ShieldAlert size={40} className="mx-auto text-amber-500" />
              <h3 className="font-semibold text-gray-900">
                {restrictedInfo.code === 'FEATURE_NOT_INCLUDED' || restrictedInfo.code === 'SUBSCRIPTION_INACTIVE'
                  ? 'Plan Upgrade Required'
                  : 'Access Restricted'}
              </h3>
              <p className="text-sm text-gray-500">
                {restrictedInfo.message ||
                  `Your current role or subscription (${plan?.name || 'Active'}) does not have access to ${currentNav?.label}.`}
              </p>
              <div className="pt-2">
                <Link href="/subscription" className="btn-secondary text-xs">Check Subscription</Link>
              </div>
            </div>
          ) : error ? (
            <div className="card p-8 text-center space-y-3">
              <p className="text-sm text-red-600">{error}</p>
              <button onClick={loadModule} className="btn-secondary text-xs">Retry</button>
            </div>
          ) : data ? (
            <ReportModuleView
              module={activeModule}
              data={data}
              extraData={extraData}
              currency={currency}
              salesDimension={salesDimension}
              onChangeSalesDimension={setSalesDimension}
              onDrillDown={(dest) => {
                if (!dest) return;
                if (dest.includes('sales')) setActiveModule('sales');
                else if (dest.includes('financial')) setActiveModule('profit_loss');
                else if (dest.includes('inventory')) setActiveModule('inventory');
                else if (dest.includes('products')) setActiveModule('products');
                else if (dest.includes('customers')) setActiveModule('customers');
                else if (dest.includes('credit')) setActiveModule('credit');
                else if (dest.includes('purchases')) setActiveModule('purchases');
              }}
              onApplySaved={(saved) => {
                setFilters((f) => ({ ...f, ...(saved.filters || {}) }));
                if (BI_NAV.some((n) => n.key === saved.reportType)) {
                  setActiveModule(saved.reportType);
                }
              }}
              onReload={loadModule}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReportModuleView({
  module,
  data,
  extraData,
  currency,
  salesDimension,
  onChangeSalesDimension,
  onDrillDown,
  onApplySaved,
  onReload,
}: {
  module: ModuleKey;
  data: any;
  extraData: any;
  currency: string;
  salesDimension: string;
  onChangeSalesDimension: (d: string) => void;
  onDrillDown: (dest?: string | null) => void;
  onApplySaved: (saved: any) => void;
  onReload: () => void;
}) {
  if (module === 'overview') {
    return (
      <div className="space-y-6">
        <KpiGrid
          kpis={data.kpis || []}
          currency={currency}
          onSelectDrillDown={(_, dest) => onDrillDown(dest)}
        />

        {data.dataQuality?.unsupportedMetrics?.length > 0 && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{data.dataQuality.unsupportedMetrics.map((m: any) => m.reason).join(' ')}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Revenue vs Expenses</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.charts?.revenueVsExpenses || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#2563eb" fill="#dbeafe" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" fill="#fee2e2" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Net Sales vs Gross Profit</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.charts?.revenueVsGrossProfit || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Net Sales" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="grossProfit" name="Gross Profit" stroke="#16a34a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Payment Method Distribution</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data.charts?.paymentMethodDistribution || []} dataKey="amount" nameKey="method" cx="50%" cy="50%" outerRadius={85} label>
                  {(data.charts?.paymentMethodDistribution || []).map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Sales by Branch</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.charts?.salesByBranch || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="storeName" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
                <Bar dataKey="revenue" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }

  if (module === 'health') {
    return (
      <div className="space-y-6">
        <div className="card p-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase text-gray-500 font-semibold">Composite Business Health Score</p>
            <p className="text-4xl font-bold text-gray-900 mt-1">{data.overallScore} / 100</p>
          </div>
          <span className="text-xs text-gray-500">Calculated strictly from live operational & financial indicators</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data.indicators || []).map((ind: any) => (
            <div key={ind.key} className="card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{ind.name}</h3>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    ind.status === 'HEALTHY'
                      ? 'bg-emerald-50 text-emerald-700'
                      : ind.status === 'ATTENTION_NEEDED'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-red-50 text-red-700'
                  }`}
                >
                  {ind.score}/100 · {ind.status}
                </span>
              </div>
              {ind.identifiedProblems?.length > 0 && (
                <ul className="text-xs text-red-600 list-disc pl-4">
                  {ind.identifiedProblems.map((p: string, idx: number) => <li key={idx}>{p}</li>)}
                </ul>
              )}
              <p className="text-xs text-gray-700">
                <span className="font-medium">Action:</span> {ind.recommendedAction}
              </p>
              <div className="text-[11px] text-gray-400">Trend: {ind.historicalTrend}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (module === 'sales') {
    const s = data.summary || {};
    const breakdown = extraData?.breakdown?.items || [];
    const txs = extraData?.transactions?.transactions || [];
    const trends = extraData?.trends?.series || [];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatBox label="Gross Sales" value={formatCurrency(s.grossSales, currency)} />
          <StatBox label="Net Sales" value={formatCurrency(s.netSales, currency)} />
          <StatBox label="Gross Profit" value={formatCurrency(s.grossProfit, currency)} sub={`${s.grossMargin}% margin`} />
          <StatBox label="Transactions" value={String(s.transactionCount || 0)} sub={`ATV: ${formatCurrency(s.averageTransactionValue, currency)}`} />
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-3">Sales & Margin Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
              <Legend />
              <Bar dataKey="netSales" name="Net Sales" fill="#2563eb" />
              <Bar dataKey="grossProfit" name="Gross Profit" fill="#16a34a" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Sales Breakdown</h3>
            <select
              className="input w-48"
              value={salesDimension}
              onChange={(e) => onChangeSalesDimension(e.target.value)}
            >
              <option value="product">By Product</option>
              <option value="category">By Category</option>
              <option value="brand">By Brand</option>
              <option value="customer">By Customer</option>
              <option value="employee">By Employee</option>
              <option value="store">By Store</option>
              <option value="paymentMethod">By Payment Method</option>
              <option value="hour">By Hour</option>
              <option value="weekday">By Weekday</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="table-header">Name</th>
                  <th className="table-header text-right">Tx Count</th>
                  <th className="table-header text-right">Net Sales</th>
                  <th className="table-header text-right">Share</th>
                </tr>
              </thead>
              <tbody>
                {breakdown.slice(0, 15).map((row: any, idx: number) => (
                  <tr key={idx} className="border-b border-gray-100 last:border-0">
                    <td className="table-cell font-medium">{row.label}</td>
                    <td className="table-cell text-right">{row.transactionCount}</td>
                    <td className="table-cell text-right">{formatCurrency(row.netSales, currency)}</td>
                    <td className="table-cell text-right">{row.sharePercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <h3 className="font-semibold text-gray-900">Transaction Drill-Down (Latest 25)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="table-header">Transaction #</th>
                  <th className="table-header">Store</th>
                  <th className="table-header">Payment</th>
                  <th className="table-header text-right">Total</th>
                  <th className="table-header text-right">COGS</th>
                  <th className="table-header text-right">Gross Profit</th>
                  <th className="table-header">Status</th>
                </tr>
              </thead>
              <tbody>
                {txs.map((t: any) => (
                  <tr key={t._id} className="border-b border-gray-100 last:border-0">
                    <td className="table-cell font-medium">
                      <Link href={`/transactions/${t._id}`} className="text-primary hover:underline">
                        {t.transactionNumber}
                      </Link>
                    </td>
                    <td className="table-cell">{t.store?.name || '—'}</td>
                    <td className="table-cell">{t.paymentMethod}</td>
                    <td className="table-cell text-right">{formatCurrency(t.totalAmount, currency)}</td>
                    <td className="table-cell text-right">{formatCurrency(t.cogs, currency)}</td>
                    <td className="table-cell text-right font-semibold">{formatCurrency(t.grossProfit, currency)}</td>
                    <td className="table-cell">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (module === 'profit_loss') {
    const st = data.statement || {};
    return (
      <div className="card p-6 space-y-4">
        <h3 className="text-lg font-semibold">Profit & Loss Statement</h3>
        <StatementRow label="Gross Sales" value={st.revenue?.grossSales} currency={currency} />
        <StatementRow label="Less: Sales Discounts" value={-(st.revenue?.salesDiscounts || 0)} currency={currency} />
        <StatementRow label="Less: Sales Returns" value={-(st.revenue?.salesReturns || 0)} currency={currency} />
        <StatementRow label="Net Sales" value={st.revenue?.netSales} currency={currency} bold />
        <StatementRow label="Less: Cost of Goods Sold (COGS)" value={-(st.directCosts?.costOfGoodsSold || 0)} currency={currency} />
        <StatementRow label={`Gross Profit (${st.grossProfitMargin || 0}%)`} value={st.grossProfit} currency={currency} bold />
        <div className="pt-2 border-t">
          <p className="text-xs font-semibold uppercase text-gray-500 mb-2">Operating Expenses</p>
          {(st.operatingExpenses?.breakdown || []).map((e: any) => (
            <StatementRow key={e.category} label={`  ${e.category}`} value={-e.amount} currency={currency} />
          ))}
          <StatementRow label="Total Operating Expenses" value={-(st.operatingExpenses?.totalOperatingExpenses || 0)} currency={currency} bold />
        </div>
        <StatementRow label={`Operating Profit (${st.operatingMargin || 0}%)`} value={st.operatingProfit} currency={currency} bold />
        <StatementRow label={`Net Profit (${st.netProfitMargin || 0}%)`} value={st.netProfit} currency={currency} bold highlight />
      </div>
    );
  }

  if (module === 'cash_flow') {
    return (
      <div className="card p-6 space-y-4">
        <h3 className="text-lg font-semibold">Cash Flow Statement</h3>
        <p className="text-xs font-semibold uppercase text-gray-500">Operating Activities</p>
        <StatementRow label="Customer Collections" value={data.operating?.customerCollections} currency={currency} />
        <StatementRow label="Supplier Payments" value={-(data.operating?.supplierPayments || 0)} currency={currency} />
        <StatementRow label="Salaries" value={-(data.operating?.salaries || 0)} currency={currency} />
        <StatementRow label="Rent" value={-(data.operating?.rent || 0)} currency={currency} />
        <StatementRow label="Utilities" value={-(data.operating?.utilities || 0)} currency={currency} />
        <StatementRow label="Other Operating Cash Outflows" value={-(data.operating?.otherOperatingCashOutflows || 0)} currency={currency} />
        <StatementRow label="Net Operating Cash Flow" value={data.operating?.netOperatingCashFlow} currency={currency} bold />

        <p className="text-xs font-semibold uppercase text-gray-500 pt-2">Investing & Financing</p>
        <StatementRow label="Net Investing Cash Flow" value={data.investing?.netInvestingCashFlow} currency={currency} />
        <StatementRow label="Net Financing Cash Flow" value={data.financing?.netFinancingCashFlow} currency={currency} />
        <StatementRow label="Net Cash Movement" value={data.summary?.netCashMovement} currency={currency} bold highlight />
        {data.summary?.closingCash !== null && (
          <StatementRow label="Closing Ledger Cash & Bank Balance" value={data.summary?.closingCash} currency={currency} bold />
        )}
      </div>
    );
  }

  if (module === 'balance_sheet') {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Balance Sheet</h3>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${data.totals?.isBalanced ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
            {data.totals?.isBalanced ? 'Balanced (Assets = Liabilities + Equity)' : `Difference: ${formatCurrency(data.totals?.balanceDifference, currency)}`}
          </span>
        </div>
        {data.notice && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">{data.notice}</div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <h4 className="font-semibold text-sm mb-2">Assets ({formatCurrency(data.totals?.totalAssets, currency)})</h4>
            {(data.assets || []).map((a: any) => (
              <StatementRow key={a.code} label={`${a.code} ${a.name}`} value={a.balance} currency={currency} />
            ))}
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-2">Liabilities ({formatCurrency(data.totals?.totalLiabilities, currency)})</h4>
            {(data.liabilities || []).map((l: any) => (
              <StatementRow key={l.code} label={`${l.code} ${l.name}`} value={l.balance} currency={currency} />
            ))}
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-2">Equity ({formatCurrency(data.totals?.totalEquity, currency)})</h4>
            {(data.equity || []).map((e: any) => (
              <StatementRow key={e.code} label={`${e.code} ${e.name}`} value={e.balance} currency={currency} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (module === 'forecast') {
    if (data.status === 'INSUFFICIENT_DATA') {
      return (
        <div className="card p-8 text-center space-y-2">
          <AlertTriangle size={36} className="mx-auto text-amber-500" />
          <h3 className="font-semibold text-gray-900">Insufficient Historical Data for Forecasting</h3>
          <p className="text-sm text-gray-600">{data.message}</p>
        </div>
      );
    }
    const combined = [
      ...(data.historicalSeries || []).slice(-30).map((d: any) => ({ date: d.date, actual: d.actualRevenue })),
      ...(data.forecastSeries || []).map((f: any) => ({
        date: f.date,
        expected: f.expectedRevenue,
        low: f.lowConfidenceRevenue,
        high: f.highConfidenceRevenue,
      })),
    ];
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatBox label="Expected Daily Sales" value={formatCurrency(data.summary?.expectedDailyRevenue, currency)} />
          <StatBox label="Expected Weekly Sales" value={formatCurrency(data.summary?.expectedWeeklyRevenue, currency)} />
          <StatBox label={`${data.horizonDays}d Revenue Forecast`} value={formatCurrency(data.summary?.expectedHorizonRevenue, currency)} />
          <StatBox label="Confidence Status" value={data.status} sub={`${data.activeHistoricalDays} historical days`} />
        </div>
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-3">Actual History vs Statistical Forecast</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={combined}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip formatter={(v) => formatCurrency(Number(v), currency)} />
              <Legend />
              <Line type="monotone" dataKey="actual" name="Actual Revenue" stroke="#2563eb" strokeWidth={2} />
              <Line type="monotone" dataKey="expected" name="Forecast Expected" stroke="#16a34a" strokeDasharray="4 4" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
          <ul className="mt-4 text-xs text-gray-500 list-disc pl-5 space-y-1">
            {(data.assumptions || []).map((a: string, i: number) => <li key={i}>{a}</li>)}
          </ul>
        </div>
      </div>
    );
  }

  if (module === 'reconciliation') {
    return (
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Accounting & Data Reconciliation</h3>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${data.reconciliation?.requiresReview ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {data.reconciliation?.status}
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatBox label="Verified Net Sales" value={formatCurrency(data.verifiedTotals?.netSales, currency)} />
          <StatBox label="Verified COGS" value={formatCurrency(data.verifiedTotals?.cogs, currency)} />
          <StatBox label="Verified Net Profit" value={formatCurrency(data.verifiedTotals?.netProfit, currency)} />
          <StatBox label="Stock Ledger Entries" value={String(data.reconciliation?.stockMovementLedgerEntries || 0)} />
        </div>
        {(data.reconciliation?.issues || []).length === 0 ? (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
            No discrepancies found across transactions, line items, payments, and inventory records.
          </div>
        ) : (
          <div className="space-y-3">
            {data.reconciliation.issues.map((iss: any, idx: number) => (
              <div key={idx} className="rounded-lg border border-red-200 bg-red-50/50 p-4 text-sm">
                <div className="font-semibold text-red-800">{iss.category} ({iss.count}) — {iss.severity}</div>
                <p className="text-xs text-gray-700 mt-1">{iss.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (module === 'saved') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-3">
          <h3 className="font-semibold text-gray-900">Saved Reports</h3>
          {data.savedReports?.length === 0 ? (
            <p className="text-sm text-gray-500">Use “Save View” in the toolbar to save custom filter presets.</p>
          ) : (
            data.savedReports.map((s: any) => (
              <div key={s._id} className="flex items-center justify-between border-b pb-2 last:border-0">
                <div>
                  <button onClick={() => onApplySaved(s)} className="font-medium text-sm text-primary hover:underline">
                    {s.name}
                  </button>
                  <p className="text-xs text-gray-500">Module: {s.reportType}</p>
                </div>
                <button
                  onClick={async () => {
                    await reportService.deleteSavedReport(s._id);
                    onReload();
                  }}
                  className="text-gray-400 hover:text-red-600 p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
        <div className="card p-6 space-y-3">
          <h3 className="font-semibold text-gray-900">Scheduled Reports</h3>
          {data.schedules?.length === 0 ? (
            <p className="text-sm text-gray-500">No recurring report schedules configured yet.</p>
          ) : (
            data.schedules.map((sc: any) => (
              <div key={sc._id} className="flex items-center justify-between border-b pb-2 last:border-0">
                <div>
                  <div className="font-medium text-sm">{sc.name}</div>
                  <div className="text-xs text-gray-500">{sc.frequency} · {sc.fileFormat} · {sc.status}</div>
                </div>
                <button
                  onClick={async () => {
                    await reportService.deleteSchedule(sc._id);
                    onReload();
                  }}
                  className="text-gray-400 hover:text-red-600 p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Generic structured renderer for Inventory, Products/ABC-XYZ, Customers, Employees, Stores, Purchases, Payments, Credit, Returns, Tax, Budgets, Operations, Audit
  const summaryObj = data.summary || data.kpis || data;
  const rowsArray =
    extraData?.valuation?.items ||
    data.products ||
    data.employees ||
    data.stores ||
    data.suppliers ||
    data.byMethod ||
    data.openLedgers ||
    data.topCustomers ||
    data.byCategory ||
    data.budgets ||
    data.recentReturns ||
    data.logs ||
    [];

  return (
    <div className="space-y-6">
      {summaryObj && typeof summaryObj === 'object' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(summaryObj)
            .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
            .slice(0, 8)
            .map(([k, v]) => (
              <StatBox
                key={k}
                label={k.replace(/([A-Z])/g, ' $1').trim()}
                value={
                  typeof v === 'number' &&
                  /amount|total|revenue|profit|cost|sales|value|payable|receivable|vat|budget|collected|refund/i.test(k) &&
                  !/count|rate|ratio|percent|days|skus|units|products/i.test(k)
                    ? formatCurrency(v, currency)
                    : String(v)
                }
              />
            ))}
        </div>
      )}

      {extraData?.abc?.items?.length > 0 && (
        <div className="card p-5 space-y-2">
          <h3 className="font-semibold text-gray-900">ABC / XYZ Matrix Summary</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(extraData.abc.matrixSummary || {}).map(([cell, cnt]: [string, any]) => (
              <span key={cell} className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium">
                {cell}: {cnt} products
              </span>
            ))}
          </div>
        </div>
      )}

      {extraData?.reorder?.items?.length > 0 && (
        <div className="card p-5 space-y-2">
          <h3 className="font-semibold text-gray-900">
            Replenishment Alerts ({extraData.reorder.totalItemsRequiringReorder})
          </h3>
          <div className="text-xs text-gray-500">
            Estimated procurement cost: {formatCurrency(extraData.reorder.totalEstimatedProcurementCost, currency)}
          </div>
        </div>
      )}

      {Array.isArray(rowsArray) && rowsArray.length > 0 ? (
        <div className="card p-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                {Object.keys(rowsArray[0])
                  .filter((k) => !k.startsWith('_') && typeof rowsArray[0][k] !== 'object')
                  .slice(0, 7)
                  .map((col) => (
                    <th key={col} className="table-header capitalize">
                      {col.replace(/([A-Z])/g, ' $1').trim()}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody>
              {rowsArray.slice(0, 40).map((row: any, idx: number) => (
                <tr key={idx} className="border-b border-gray-100 last:border-0">
                  {Object.keys(rowsArray[0])
                    .filter((k) => !k.startsWith('_') && typeof rowsArray[0][k] !== 'object')
                    .slice(0, 7)
                    .map((col) => (
                      <td key={col} className="table-cell">
                        {typeof row[col] === 'number' &&
                        /revenue|profit|cost|amount|value|balance|spent|price|paid/i.test(col)
                          ? formatCurrency(row[col], currency)
                          : String(row[col] ?? '—')}
                      </td>
                    ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card p-8 text-center text-sm text-gray-500">
          No detailed records recorded for this module in the selected period.
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-gray-500 uppercase truncate">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}

function StatementRow({
  label,
  value,
  currency,
  bold,
  highlight,
}: {
  label: string;
  value?: number;
  currency: string;
  bold?: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between py-1.5 text-sm ${
        bold ? 'font-semibold border-t border-gray-100 pt-2' : ''
      } ${highlight ? 'text-primary text-base' : 'text-gray-800'}`}
    >
      <span>{label}</span>
      <span>{formatCurrency(value || 0, currency)}</span>
    </div>
  );
}
