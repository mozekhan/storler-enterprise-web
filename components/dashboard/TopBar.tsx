'use client';
import { useAuth } from '@/lib/AuthContext';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import api from '@/lib/api';
import Link from 'next/link';
import { LogOut, ChevronDown, Bell, Store as StoreIcon } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

export function TopBar() {
  const { user, logout } = useAuth();
  const { businesses, activeBusiness, switchBusiness } = useBusiness();
  const { stores, activeStore, setActiveStore } = useStore();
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
    if (!activeBusiness) return;
    api.get('/enterprise/notifications', { params: { unreadOnly: 'true', limit: 1 } })
      .then((res) => setUnreadCount(res.data.data?.unreadCount || 0))
      .catch(() => {});
  }, [activeBusiness]);

  return (
    <header ref={containerRef} className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6 gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <button
            onClick={() => { setSwitchOpen(!switchOpen); setStoreOpen(false); setMenuOpen(false); }}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
          >
            <Building2Icon />
            <span className="font-medium">{activeBusiness?.name || 'Select business'}</span>
            <ChevronDown size={14} />
          </button>
          {switchOpen && businesses.length > 0 && (
            <div className="absolute top-full mt-1 w-64 rounded-lg border border-gray-200 bg-white shadow-lg z-20">
              {businesses.map((b) => (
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
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg"
                >
                  <div className="font-medium">{b.name}</div>
                  <div className="text-xs text-gray-500">{b.role}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {stores.length > 0 && (
          <div className="relative">
            <button
              onClick={() => { setStoreOpen(!storeOpen); setSwitchOpen(false); setMenuOpen(false); }}
              className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
            >
              <StoreIcon size={15} className="text-gray-500" />
              <span className="font-medium">{activeStore?.name || 'Select store'}</span>
              <ChevronDown size={14} />
            </button>
            {storeOpen && (
              <div className="absolute top-full mt-1 w-56 rounded-lg border border-gray-200 bg-white shadow-lg z-20 max-h-64 overflow-y-auto">
                {stores.map((s) => (
                  <button
                    key={s._id}
                    onClick={() => {
                      setActiveStore(s);
                      setStoreOpen(false);
                    }}
                    className={`block w-full px-4 py-2 text-left text-sm hover:bg-gray-50 ${activeStore?._id === s._id ? 'bg-primary-50 text-primary-600 font-medium' : ''}`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Link href="/notifications" className="relative p-2 rounded-lg hover:bg-gray-100" aria-label="Notifications">
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>
        <div className="relative">
          <button
            onClick={() => { setMenuOpen(!menuOpen); setSwitchOpen(false); setStoreOpen(false); }}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-gray-50"
          >
            <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <span className="hidden md:inline font-medium">{user?.firstName} {user?.lastName}</span>
            <ChevronDown size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-gray-200 bg-white shadow-lg z-20">
              <button
                onClick={() => logout()}
                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-left text-red-600 hover:bg-red-50 rounded-lg"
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

function Building2Icon() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 21h18M9 8h1m-1 4h1m-1 4h1m4-8h1m-1 4h1m-1 4h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" />
    </svg>
  );
}
