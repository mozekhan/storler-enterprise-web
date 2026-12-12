'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useBusiness } from '@/lib/BusinessContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import {
  Bell,
  Info,
  Package,
  DollarSign,
  Check,
  CheckCheck,
  Trash2,
} from 'lucide-react';

const TYPE_ICONS: Record<string, any> = {
  TRANSACTION: DollarSign,
  INVENTORY: Package,
  PAYMENT: DollarSign,
  SYSTEM: Info,
  REPORT: Info,
};

const PRIORITY_STYLES: Record<string, string> = {
  LOW: 'bg-gray-100 text-gray-700',
  MEDIUM: 'bg-blue-100 text-blue-700',
  HIGH: 'bg-amber-100 text-amber-700',
  URGENT: 'bg-red-100 text-red-700',
};

export default function NotificationsPage() {
  const { activeBusiness } = useBusiness();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [storeFilter, setStoreFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });

  const notifyHeader = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storler:notifications-updated'));
    }
  };

  const load = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (filter === 'unread') params.unreadOnly = 'true';
      if (storeFilter !== 'all') params.storeId = storeFilter;
      const res = await api.get('/enterprise/notifications', { params });
      setNotifications(res.data.data?.notifications || []);
      setUnreadCount(res.data.data?.unreadCount || 0);
      const pg = res.data.data?.pagination || res.data.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
    } catch (err) {
      console.error('[notifications]', err);
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, page, filter, storeFilter]);

  useEffect(() => {
    setPage(1);
  }, [filter, storeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleMarkRead(id: string) {
    try {
      await api.put(`/enterprise/notifications/${id}/read`);
      setNotifications((prev) =>
        filter === 'unread'
          ? prev.filter((n) => n._id !== id)
          : prev.map((n) => (n._id === id ? { ...n, read: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      notifyHeader();
    } catch (err) {
      console.error('[markRead]', err);
    }
  }

  async function handleMarkAllRead() {
    setBusy(true);
    try {
      const params = storeFilter !== 'all' ? { storeId: storeFilter } : {};
      await api.put('/enterprise/notifications/read-all', {}, { params });
      await load();
      notifyHeader();
    } catch (err) {
      console.error('[markAllRead]', err);
    } finally {
      setBusy(false);
    }
  }

  async function handleClearAll() {
    if (!confirm('Clear all notifications in this view? This cannot be undone.')) return;
    setBusy(true);
    try {
      const params = storeFilter !== 'all' ? { storeId: storeFilter } : {};
      await api.delete('/enterprise/notifications', { params });
      setNotifications([]);
      setUnreadCount(0);
      notifyHeader();
    } catch (err) {
      console.error('[clearAll]', err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteOne(id: string) {
    try {
      const target = notifications.find((n) => n._id === id);
      await api.delete(`/enterprise/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (target && !target.read) setUnreadCount((c) => Math.max(0, c - 1));
      notifyHeader();
    } catch (err) {
      console.error('[deleteNotification]', err);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/notifications/settings" className="btn-secondary text-xs">
            Settings & Preferences
          </Link>
          <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} allLabel="All Stores" />
          <button
            onClick={() => setFilter('all')}
            className={filter === 'all' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={filter === 'unread' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
          >
            Unread {unreadCount > 0 && `(${unreadCount})`}
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              disabled={busy}
              className="btn-secondary text-xs text-emerald-700"
            >
              <CheckCheck size={14} /> Read All
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={handleClearAll}
              disabled={busy}
              className="btn-secondary text-xs text-red-600"
            >
              <Trash2 size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="card p-12 text-center text-gray-500">Loading…</div>
      ) : notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">No notifications</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const Icon = TYPE_ICONS[n.type] || Bell;
            const priorityCls = PRIORITY_STYLES[n.priority] || 'bg-gray-100 text-gray-700';
            return (
              <div
                key={n._id}
                className={`card p-4 transition ${!n.read ? 'border-l-4 border-l-primary bg-indigo-50/20' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2 shrink-0">
                    <Icon size={18} className="text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm text-gray-900">{n.title}</h3>
                      <span className={`badge ${priorityCls}`}>{n.priority}</span>
                      {!n.read && <span className="badge bg-primary-100 text-primary-700">New</span>}
                    </div>
                    <p className="text-sm text-gray-600">{n.message}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span>{formatDate(n.createdAt)}</span>
                      {n.storeId?.name && <span>· {n.storeId.name}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {!n.read && (
                      <button
                        onClick={() => handleMarkRead(n._id)}
                        className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 transition"
                        title="Mark as Read"
                      >
                        <Check size={15} />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteOne(n._id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition"
                      title="Delete Notification"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="card overflow-hidden mt-3">
            <Pagination
              page={page}
              totalPages={pagination.pages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
