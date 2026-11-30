'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import api from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { Package, AlertTriangle, TrendingDown, DollarSign, Search } from 'lucide-react';

interface InventoryRow {
  _id: string;
  productName: string;
  sku: string;
  category: string;
  storeName: string;
  storeCode: string;
  quantity: number;
  reservedQuantity: number;
  reorderPoint: number;
  unitPrice: number;
  totalValue: number;
  warehouseLocation: { aisle?: string; shelf?: string; bin?: string };
}

interface Summary {
  totalItems: number;
  totalReserved: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalValue: number;
}

export default function InventoryPage() {
  const { activeBusiness, businesses } = useBusiness();
  const [data, setData] = useState<InventoryRow[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', lowStockOnly: false, storeId: '' });
  const [stores, setStores] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (filters.lowStockOnly) params.lowStockOnly = 'true';
      if (filters.storeId) params.storeId = filters.storeId;

      const res = await api.get('/enterprise/inventory-overview', { params });
      setData(res.data.data.inventory || []);
      setSummary(res.data.data.summary || null);
    } catch (err) {
      console.error('[inventory]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeBusiness) {
      load();
      // Load stores for filter dropdown
      api.get('/stores?limit=100').then((res) => {
        setStores(res.data.data?.stores || []);
      }).catch(() => setStores([]));
    }
  }, [activeBusiness, filters.lowStockOnly, filters.storeId]);

  const currency = activeBusiness?.currency || 'NGN';
  const filtered = data.filter((row) =>
    !filters.search ||
    row.productName?.toLowerCase().includes(filters.search.toLowerCase()) ||
    row.sku?.toLowerCase().includes(filters.search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
        <p className="text-sm text-gray-500 mt-1">Consolidated stock across all stores</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard icon={Package} label="Total Items" value={(summary?.totalItems || 0).toLocaleString()} accent="bg-blue-50 text-blue-600" />
        <SummaryCard icon={DollarSign} label="Total Value" value={formatCurrency(summary?.totalValue || 0, currency)} accent="bg-green-50 text-green-600" />
        <SummaryCard icon={AlertTriangle} label="Low Stock" value={(summary?.lowStockCount || 0).toLocaleString()} accent="bg-amber-50 text-amber-600" />
        <SummaryCard icon={TrendingDown} label="Out of Stock" value={(summary?.outOfStockCount || 0).toLocaleString()} accent="bg-red-50 text-red-600" />
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by product name or SKU..."
            className="input pl-9"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select
          className="input w-auto"
          value={filters.storeId}
          onChange={(e) => setFilters({ ...filters, storeId: e.target.value })}
        >
          <option value="">All stores</option>
          {stores.map((s: any) => (
            <option key={s._id} value={s._id}>{s.name}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={filters.lowStockOnly}
            onChange={(e) => setFilters({ ...filters, lowStockOnly: e.target.checked })}
            className="rounded border-gray-300"
          />
          Low stock only
        </label>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No inventory records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-header">Product</th>
                  <th className="table-header">SKU</th>
                  <th className="table-header">Category</th>
                  <th className="table-header">Store</th>
                  <th className="table-header text-right">Qty</th>
                  <th className="table-header text-right">Reserved</th>
                  <th className="table-header text-right">Reorder</th>
                  <th className="table-header text-right">Value</th>
                  <th className="table-header">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const status =
                    row.quantity === 0
                      ? { label: 'Out of Stock', cls: 'bg-red-100 text-red-700' }
                      : row.quantity <= row.reorderPoint
                      ? { label: 'Low Stock', cls: 'bg-amber-100 text-amber-700' }
                      : { label: 'In Stock', cls: 'bg-green-100 text-green-700' };
                  return (
                    <tr key={row._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                      <td className="table-cell font-medium">{row.productName || 'Unknown'}</td>
                      <td className="table-cell text-gray-500 font-mono text-xs">{row.sku || '—'}</td>
                      <td className="table-cell text-gray-500">{row.category || '—'}</td>
                      <td className="table-cell text-gray-500">{row.storeName || '—'}</td>
                      <td className="table-cell text-right font-medium">{row.quantity}</td>
                      <td className="table-cell text-right text-gray-500">{row.reservedQuantity}</td>
                      <td className="table-cell text-right text-gray-500">{row.reorderPoint}</td>
                      <td className="table-cell text-right">{formatCurrency(row.quantity * row.unitPrice, currency)}</td>
                      <td className="table-cell">
                        <span className={`badge ${status.cls}`}>{status.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, accent }: any) {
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