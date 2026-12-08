'use client';
import { useAuth } from '@/lib/AuthContext';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import { useSubscription } from '@/lib/SubscriptionContext';
import api from '@/lib/api';
import Link from 'next/link';
import {
  LogOut,
  ChevronDown,
  Bell,
  Store as StoreIcon,
  Building2,
  Check,
  Crown,
  CreditCard,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { clsx } from 'clsx';

export function TopBar() {
  const { user, logout } = useAuth();
  const { businesses, activeBusiness, switchBusiness } = useBusiness();
  const { stores, activeStore, setActiveStore } = useStore();
  const { isEnterprise, plan } = useSubscription();
  const [menuOpen, setMenuOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setSwitchOpen(false);
        setStoreOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!activeBusiness) {
      setUnreadCount(0);
      return;
    }

    const fetchUnread = () => {
      const storeQuery = activeStore?._id ? `&storeId=${encodeURIComponent(activeStore._id)}` : '';
      const endpoint = isEnterprise
        ? `/enterprise/notifications?unreadOnly=true&limit=1${storeQuery}`
        : `/notifications/unread-count${activeStore?._id ? `?storeId=${encodeURIComponent(activeStore._id)}` : ''}`;
      api
        .get(endpoint)
        .then((res) =>
          setUnreadCount(res.data.data?.unreadCount ?? res.data.data?.count ?? 0),
        )
        .catch(() => setUnreadCount(0));
    };

    fetchUnread();
    const handler = () => fetchUnread();
    window.addEventListener('storler:notifications-updated', handler);
    return () => window.removeEventListener('storler:notifications-updated', handler);
  }, [activeBusiness, activeStore?._id, isEnterprise]);

  const initials =
    `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'U';

  return (
    <header
      ref={containerRef}
      className="no-print flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-5 lg:px-6 gap-3 sticky top-0 z-30"
    >
      {/* Left: Business & Store Switchers */}
      <div className="flex items-center gap-2.5 flex-wrap">
        {/* Business Switcher */}
        <div className="relative">
          <button
            onClick={() => {
              setSwitchOpen(!switchOpen);
              setStoreOpen(false);
              setMenuOpen(false);
            }}
            className={clsx(
              'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer',
              switchOpen
                ? 'border-[#5145CD] bg-indigo-50/70 text-[#4338CA] ring-2 ring-indigo-100'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-slate-50',
            )}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100 text-[#5145CD]">
              <Building2 size={14} />
            </span>
            <span className="max-w-[150px] truncate">
              {activeBusiness?.name || 'Select business'}
            </span>
            <ChevronDown
              size={14}
              className={clsx(
                'text-slate-400 transition-transform duration-200',
                switchOpen && 'rotate-180 text-[#5145CD]',
              )}
            />
          </button>

          {switchOpen && businesses.length > 0 && (
            <div className="animate-dropdown-left dropdown-panel absolute left-0 top-full mt-2 w-72 p-1.5 z-30">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Switch Business ({businesses.length})
              </div>
              <div className="max-h-64 overflow-y-auto space-y-0.5">
                {businesses.map((b) => {
                  const isActive = activeBusiness?._id === b._id;
                  return (
                    <button
                      key={b._id}
                      onClick={async () => {
                        try {
                          await switchBusiness(b._id);
                        } catch {
                          // handled in context
                        } finally {
                          setSwitchOpen(false);
                        }
                      }}
                      className={clsx(
                        'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                        isActive
                          ? 'bg-indigo-50 text-[#4338CA]'
                          : 'text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{b.name}</div>
                        <div className="text-[11px] text-slate-400 capitalize">
                          {String(b.role || '').replace(/_/g, ' ').toLowerCase()}
                        </div>
                      </div>
                      {isActive && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5145CD] text-white">
                          <Check size={12} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Store / Branch Switcher */}
        {stores.length > 0 && (
          <div className="relative">
            <button
              onClick={() => {
                setStoreOpen(!storeOpen);
                setSwitchOpen(false);
                setMenuOpen(false);
              }}
              className={clsx(
                'flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer',
                storeOpen
                  ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800 ring-2 ring-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50',
              )}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <StoreIcon size={14} />
              </span>
              <span className="max-w-[140px] truncate">
                {activeStore?.name || 'All branches'}
              </span>
              <ChevronDown
                size={14}
                className={clsx(
                  'text-slate-400 transition-transform duration-200',
                  storeOpen && 'rotate-180 text-emerald-600',
                )}
              />
            </button>

            {storeOpen && (
              <div className="animate-dropdown-left dropdown-panel absolute left-0 top-full mt-2 w-64 p-1.5 z-30">
                <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Branch ({stores.length})
                </div>
                <div className="max-h-64 overflow-y-auto space-y-0.5">
                  {stores.map((s) => {
                    const isActive = activeStore?._id === s._id;
                    return (
                      <button
                        key={s._id}
                        onClick={() => {
                          setActiveStore(s);
                          setStoreOpen(false);
                        }}
                        className={clsx(
                          'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                          isActive
                            ? 'bg-emerald-50 text-emerald-800 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50',
                        )}
                      >
                        <span className="truncate">{s.name}</span>
                        {isActive && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Check size={12} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Plan Pill, Notifications, User Profile */}
      <div className="flex items-center gap-2.5">
        {plan?.code && (
          <Link
            href="/subscription"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
          >
            <Crown size={12} className="text-amber-600" />
            {plan.code}
          </Link>
        )}

        <Link
          href="/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-[#5145CD]"
          aria-label="Notifications"
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4.5 min-w-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setMenuOpen(!menuOpen);
              setSwitchOpen(false);
              setStoreOpen(false);
            }}
            className={clsx(
              'flex items-center gap-2 rounded-xl border px-2 py-1.5 text-xs transition-all duration-200 cursor-pointer',
              menuOpen
                ? 'border-[#5145CD] bg-indigo-50/60 ring-2 ring-indigo-100'
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
            )}
          >
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#5145CD] to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-xs">
              {initials}
            </div>
            <div className="hidden md:block text-left leading-tight pr-1">
              <div className="font-semibold text-slate-800">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="text-[10px] text-slate-400 capitalize">
                {String(user?.role || '').replace(/_/g, ' ').toLowerCase()}
              </div>
            </div>
            <ChevronDown
              size={14}
              className={clsx(
                'text-slate-400 transition-transform duration-200',
                menuOpen && 'rotate-180 text-[#5145CD]',
              )}
            />
          </button>

          {menuOpen && (
            <div className="animate-dropdown dropdown-panel absolute right-0 top-full mt-2 w-56 p-1.5 z-30">
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
              </div>
              <Link
                href="/subscription"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <CreditCard size={14} className="text-slate-400" />
                Subscription &amp; Billing
              </Link>
              <button
                onClick={() => logout()}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
