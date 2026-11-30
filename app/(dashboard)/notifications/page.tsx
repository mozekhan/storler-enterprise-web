'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Bell, AlertTriangle, Info, CheckCircle, Package, DollarSign } from 'lucide-react';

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
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/enterprise/notifications', {
        params: filter === 'unread' ? { unreadOnly: 'true' } : {},
      });
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (err) {
      console.error('[notifications]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, filter]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={filter === 'all' ? 'btn-primary' : 'btn-secondary'}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={filter === 'unread' ? 'btn-primary' : 'btn-secondary'}
          >
            Unread {unreadCount > 0 && `(${unreadCount})`}
          </button>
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
                className={`card p-4 ${!n.read ? 'border-l-4 border-l-primary' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-100 p-2">
                    <Icon size={18} className="text-gray-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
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
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}