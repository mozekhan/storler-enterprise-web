'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import Pagination from '@/components/ui/Pagination';
import api from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { Package, AlertTriangle, TrendingDown, DollarSign, Search, SlidersHorizontal, MapPin, X } from 'lucide-react';

interface InventoryRow {
  _id: string;
  productId?: string;
  storeId?: string;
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
  warehouseLocation: { aisle?: string; shelf?: string; bin?: string; zone?: string };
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
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 25 });
  const [filters, setFilters] = useState({ search: '', lowStockOnly: false, storeId: '' });
  const [stores, setStores] = useState<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<InventoryRow | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustMode, setAdjustMode] = useState<'add' | 'remove'>('add');
  const [adjustReason, setAdjustReason] = useState('');
  const [locForm, setLocForm] = useState({ aisle: '', shelf: '', bin: '', zone: '', reorderPoint: '' });
  const [submitting, setSubmitting] = useState(false);
  const [modalNotice, setModalNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openDetail = (row: InventoryRow) => {
    setSelectedItem(row);
    setAdjustDelta('');
    setAdjustMode('add');
    setAdjustReason('');
    setLocForm({
      aisle: row.warehouseLocation?.aisle || '',
      shelf: row.warehouseLocation?.shelf || '',
      bin: row.warehouseLocation?.bin || '',
      zone: row.warehouseLocation?.zone || '',
      reorderPoint: String(row.reorderPoint ?? 0),
    });
    setModalNotice(null);
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem?.productId) {
      setModalNotice({ type: 'err', text: 'Missing product identifier for adjustment.' });
      return;
    }
    const qty = Number(adjustDelta);
    if (!qty || qty <= 0) {
      setModalNotice({ type: 'err', text: 'Enter a positive adjustment quantity.' });
      return;
    }
    if (!adjustReason.trim()) {
      setModalNotice({ type: 'err', text: 'Reason is required for stock adjustment.' });
      return;
    }
    const signedQty = adjustMode === 'remove' ? -qty : qty;
    setSubmitting(true);
    setModalNotice(null);
    try {
      await api.post('/inventory/adjust', {
        productId: selectedItem.productId,
        storeId: selectedItem.storeId,
        quantity: signedQty,
        reason: adjustReason.trim(),
      });
      setModalNotice({ type: 'ok', text: `Stock adjusted by ${signedQty > 0 ? '+' : ''}${signedQty} unit(s).` });
      setSelectedItem((prev) => (prev ? { ...prev, quantity: Math.max(0, prev.quantity + signedQty) } : null));
      setAdjustDelta('');
      setAdjustReason('');
      load();
    } catch (err: any) {
      setModalNotice({ type: 'err', text: err.response?.data?.message || 'Stock adjustment failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSubmitting(true);
    setModalNotice(null);
    try {
      await api.patch(`/inventory/${selectedItem._id}/location`, {
        aisle: locForm.aisle,
        shelf: locForm.shelf,
        bin: locForm.bin,
        zone: locForm.zone,
        reorderPoint: locForm.reorderPoint !== '' ? Number(locForm.reorderPoint) : undefined,
      });
      setModalNotice({ type: 'ok', text: 'Warehouse location & reorder point saved.' });
      setSelectedItem((prev) =>
        prev
          ? {
              ...prev,
              reorderPoint: locForm.reorderPoint !== '' ? Number(locForm.reorderPoint) : prev.reorderPoint,
              warehouseLocation: { aisle: locForm.aisle, shelf: locForm.shelf, bin: locForm.bin, zone: locForm.zone },
            }
          : null,
      );
      load();
    } catch (err: any) {
      setModalNotice({ type: 'err', text: err.response?.data?.message || 'Failed to update location.' });
    } finally {
      setSubmitting(false);
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 25 };
      if (filters.lowStockOnly) params.lowStockOnly = 'true';
      if (filters.storeId) params.storeId = filters.storeId;

      const res = await api.get('/enterprise/inventory-overview', { params });
      setData(res.data.data.inventory || []);
      setSummary(res.data.data.summary || null);
      const pg = res.data.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 25 });
    } catch (err) {
      console.error('[inventory]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [filters.lowStockOnly, filters.storeId]);

  useEffect(() => {
    if (activeBusiness) {
      load();
      api.get('/stores?limit=100').then((res) => {
        setStores(res.data.data?.stores || []);
      }).catch(() => setStores([]));
    }
  }, [activeBusiness, page, filters.lowStockOnly, filters.storeId]);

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
                  <th className="table-header text-right">Actions</th>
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
                      <td className="table-cell text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(row)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <SlidersHorizontal size={13} /> Detail / Adjust
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          totalPages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>

      {/* Inventory Detail, Stock Adjust & Warehouse Location Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 truncate">{selectedItem.productName}</h3>
                <p className="text-xs text-gray-500 truncate">
                  SKU: {selectedItem.sku || '—'} • {selectedItem.storeName}
                </p>
              </div>
              <button onClick={() => setSelectedItem(null)} className="p-2 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 min-h-0 space-y-5">
              {modalNotice && (
                <div
                  className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                    modalNotice.type === 'ok'
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {modalNotice.text}
                </div>
              )}

              {/* Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-gray-200 p-3 bg-gray-50">
                  <div className="text-[11px] text-gray-500">Available Qty</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">{selectedItem.quantity}</div>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 bg-gray-50">
                  <div className="text-[11px] text-gray-500">Reserved</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">{selectedItem.reservedQuantity}</div>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 bg-gray-50">
                  <div className="text-[11px] text-gray-500">Reorder Point</div>
                  <div className="text-lg font-bold text-gray-900 mt-0.5">{selectedItem.reorderPoint}</div>
                </div>
                <div className="rounded-xl border border-gray-200 p-3 bg-gray-50">
                  <div className="text-[11px] text-gray-500">Stock Value</div>
                  <div className="text-sm font-bold text-gray-900 mt-1">
                    {formatCurrency(selectedItem.quantity * selectedItem.unitPrice, currency)}
                  </div>
                </div>
              </div>

              {/* Adjust Stock Form */}
              <form onSubmit={handleAdjustStock} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
                <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <SlidersHorizontal size={15} className="text-primary" /> Adjust Stock Quantity
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="label">Action</label>
                    <select
                      className="input"
                      value={adjustMode}
                      onChange={(e) => setAdjustMode(e.target.value as 'add' | 'remove')}
                    >
                      <option value="add">Add Stock (+)</option>
                      <option value="remove">Remove Stock (-)</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Quantity *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="input"
                      placeholder="e.g. 25"
                      value={adjustDelta}
                      onChange={(e) => setAdjustDelta(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Reason *</label>
                    <input
                      type="text"
                      required
                      className="input"
                      placeholder="e.g. Restock, Damaged, Audit"
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" disabled={submitting} className="btn-primary text-xs">
                  {submitting ? 'Applying…' : 'Apply Stock Adjustment'}
                </button>
              </form>

              {/* Warehouse Location Form */}
              <form onSubmit={handleUpdateLocation} className="rounded-xl border border-gray-200 p-4 space-y-3">
                <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <MapPin size={15} className="text-emerald-600" /> Warehouse Location & Reorder Level
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="label">Zone</label>
                    <input
                      className="input"
                      placeholder="e.g. A"
                      value={locForm.zone}
                      onChange={(e) => setLocForm((f) => ({ ...f, zone: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="label">Aisle</label>
                    <input
                      className="input"
                      placeholder="e.g. 02"
                      value={locForm.aisle}
                      onChange={(e) => setLocForm((f) => ({ ...f, aisle: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="label">Shelf</label>
                    <input
                      className="input"
                      placeholder="e.g. S3"
                      value={locForm.shelf}
                      onChange={(e) => setLocForm((f) => ({ ...f, shelf: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="label">Bin</label>
                    <input
                      className="input"
                      placeholder="e.g. B12"
                      value={locForm.bin}
                      onChange={(e) => setLocForm((f) => ({ ...f, bin: e.target.value }))}
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label">Reorder Pt</label>
                    <input
                      type="number"
                      min="0"
                      className="input"
                      placeholder="10"
                      value={locForm.reorderPoint}
                      onChange={(e) => setLocForm((f) => ({ ...f, reorderPoint: e.target.value }))}
                    />
                  </div>
                </div>
                <button type="submit" disabled={submitting} className="btn-secondary text-xs">
                  {submitting ? 'Saving…' : 'Save Warehouse Location'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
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