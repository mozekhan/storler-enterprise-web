'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Building2,
  DollarSign,
  Package,
  Users,
  FileBarChart,
  Bell,
  ChevronLeft,
  Store,
  ShoppingCart,
  Receipt,
  TrendingDown,
  Layers,
  CreditCard,
  Menu,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';

const NAV_ITEMS = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/businesses', label: 'Businesses', icon: Building2 },
  { href: '/stores', label: 'Stores', icon: Store },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/transactions', label: 'Transactions', icon: ShoppingCart },
  { href: '/payments', label: 'Payments', icon: DollarSign },
  { href: '/receipts', label: 'Receipts', icon: Receipt },
  { href: '/expenses', label: 'Expenses', icon: TrendingDown },
  { href: '/inventory', label: 'Inventory', icon: Layers },
  { href: '/staff', label: 'Staff', icon: Users },
  { href: '/financials', label: 'Financials', icon: FileBarChart },
  { href: '/reports', label: 'Reports', icon: FileBarChart },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/subscription', label: 'Subscription', icon: CreditCard },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={clsx(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-primary-50 text-primary-600'
                : 'text-gray-700 hover:bg-gray-100',
            )}
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed bottom-4 right-4 z-40 rounded-full bg-primary p-3 text-white shadow-lg"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative flex flex-col w-64 bg-white border-r border-gray-200 z-10">
            <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200">
              <span className="text-lg font-bold text-gray-900">Storler</span>
              <button onClick={() => setMobileOpen(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      <aside
        className={clsx(
          'hidden md:flex flex-col border-r border-gray-200 bg-white transition-all shrink-0',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200">
          {!collapsed && (
            <span className="text-lg font-bold text-gray-900">Storler</span>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-lg hover:bg-gray-100"
            aria-label="Toggle sidebar"
          >
            <ChevronLeft size={16} className={collapsed ? 'rotate-180' : ''} />
          </button>
        </div>
        {navContent}
      </aside>
    </>
  );
}
