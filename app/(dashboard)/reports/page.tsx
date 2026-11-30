'use client';
import { useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import { reportService } from '@/lib/reportService';
import { formatCurrency, formatDate } from '@/lib/format';
import { FileBarChart, Download, Calendar } from 'lucide-react';

type ReportKind = 'sales' | 'inventory' | 'financial' | 'audit';

const REPORTS: { key: ReportKind; label: string; description: string }[] = [
  { key: 'sales', label: 'Sales Report', description: 'Revenue, transactions, top products, staff performance' },
  { key: 'inventory', label: 'Inventory Report', description: 'Stock levels, low-stock, category breakdown' },
  { key: 'financial', label: 'Financial Report', description: 'Revenue, tax, discounts, payment breakdown' },
  { key: 'audit', label: 'Audit Report', description: 'Activity log, user actions, security events' },
];

export default function ReportsPage() {
  const { activeBusiness } = useBusiness();
  const [kind, setKind] = useState<ReportKind>('sales');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const currency = activeBusiness?.currency || 'NGN';

  const generate = async () => {
    setLoading(true);
    setData(null);
    setError('');
    try {
      const params: any = { ...dateRange };
      let result;
      switch (kind) {
        case 'sales':
          result = await reportService.getSalesReport(params);
          break;
        case 'inventory':
          result = await reportService.getInventoryReport(params);
          break;
        case 'financial':
          result = await reportService.getFinancialReport(params);
          break;
        case 'audit':
          result = await reportService.getAuditReport(params);
          break;
      }
      setData(result);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    setDownloading(true);
    setError('');
    try {
      const blob = await reportService.downloadPDF(kind, dateRange);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}_report_${dateRange.startDate}_${dateRange.endDate}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to download PDF');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-1">Generate and export business reports</p>
      </div>

      {/* Report kind selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORTS.map((r) => (
          <button
            key={r.key}
            onClick={() => { setKind(r.key); setData(null); }}
            className={`card p-4 text-left transition-all ${
              kind === r.key ? 'ring-2 ring-primary bg-primary-50' : 'hover:shadow-md'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <FileBarChart size={18} className={kind === r.key ? 'text-primary-600' : 'text-gray-400'} />
              <span className="font-semibold text-sm">{r.label}</span>
            </div>
            <p className="text-xs text-gray-500">{r.description}</p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="card p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="label">Start Date</label>
          <input
            type="date"
            className="input"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
          />
        </div>
        <div>
          <label className="label">End Date</label>
          <input
            type="date"
            className="input"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
          />
        </div>
        <button onClick={generate} disabled={loading} className="btn-primary">
          <Calendar size={16} />
          {loading ? 'Generating…' : 'Generate'}
        </button>
        <button onClick={downloadPDF} disabled={downloading} className="btn-secondary">
          <Download size={16} />
          {downloading ? 'Downloading…' : 'Download PDF'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700">{error}</div>
      )}

      {/* Report content */}
      {data && (
        <div className="card p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold capitalize">{kind} Report</h2>
            <p className="text-sm text-gray-500">
              {formatDate(dateRange.startDate)} — {formatDate(dateRange.endDate)}
            </p>
          </div>

          {/* Summary */}
          {data.summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(data.summary)
                .filter(([k, v]) => typeof v === 'number')
                .map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500 uppercase">{k.replace(/([A-Z])/g, ' $1').trim()}</p>
                    <p className="text-lg font-semibold text-gray-900 mt-1">
                      {k.toLowerCase().includes('revenue') || k.toLowerCase().includes('amount') || k.toLowerCase().includes('tax') || k.toLowerCase().includes('discount')
                        ? formatCurrency(v as number, currency)
                        : (v as number).toLocaleString()}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {/* Tables for known report shapes */}
          {kind === 'sales' && data.topProducts && (
            <div>
              <h3 className="text-sm font-semibold mb-2">Top Products</h3>
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="table-header">Product</th>
                    <th className="table-header text-right">Quantity</th>
                    <th className="table-header text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.slice(0, 10).map((p: any) => (
                    <tr key={p.productId || p._id} className="border-b border-gray-100 last:border-0">
                      <td className="table-cell">{p.productName || p.name}</td>
                      <td className="table-cell text-right">{p.totalQuantity || 0}</td>
                      <td className="table-cell text-right">{formatCurrency(p.totalRevenue || 0, currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {kind === 'inventory' && data.inventory && (
            <div>
              <h3 className="text-sm font-semibold mb-2">Inventory Items ({data.inventory.length})</h3>
              <div className="text-sm text-gray-500">
                Detailed inventory table shown in the Inventory page. This report provides the aggregated snapshot above.
              </div>
            </div>
          )}

          {/* Raw fallback for reports without specific rendering */}
          {!data.summary && (
            <pre className="rounded-lg bg-gray-50 p-4 text-xs overflow-x-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {!data && !loading && (
        <div className="card p-12 text-center">
          <FileBarChart size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">Select a report type and date range, then click Generate.</p>
        </div>
      )}
    </div>
  );
}