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
  BookOpen,
  FileText,
  Palette,
  Sparkles,
  BarChart3,
  Tags,
  UserCheck,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';
import { StorlerLogo } from '@/components/ui/StorlerLogo';
import { useAuth } from '@/lib/AuthContext';
import { hasAnyPermission } from '@/lib/permissions';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { href: '/overview', label: 'Overview', icon: LayoutDashboard, perms: [] },
      { href: '/businesses', label: 'Businesses', icon: Building2, perms: ['store:manage'] },
      { href: '/stores', label: 'Stores', icon: Store, perms: ['store:manage', 'store:view:all'] },
      { href: '/staff', label: 'Staff & Roles', icon: Users, perms: ['user:create', 'user:update', 'store:manage'] },
    ],
  },
  {
    label: 'Commerce & Stock',
    items: [
      { href: '/products', label: 'Products', icon: Package, perms: ['product:read'] },
      { href: '/pricing', label: 'Pricing Engine', icon: Tags, perms: ['pricing:read', 'pricing:update'] },
      { href: '/customers', label: 'Customers', icon: UserCheck, perms: ['customer:read', 'customer:manage'] },
      { href: '/inventory', label: 'Inventory', icon: Layers, perms: ['inventory:read'] },
      { href: '/procurement', label: 'Procurement & Returns', icon: Truck, perms: ['supplier:read', 'purchase:read', 'return:process'] },
      { href: '/transactions', label: 'Transactions', icon: ShoppingCart, perms: ['transaction:read:all', 'transaction:read:own'] },
      { href: '/receipts', label: 'Receipts', icon: Receipt, perms: ['transaction:read:all', 'transaction:read:own'] },
    ],
  },
  {
    label: 'Finance & BI',
    items: [
      { href: '/payments', label: 'Payments', icon: DollarSign, perms: ['payment:process', 'report:payment:read'] },
      { href: '/expenses', label: 'Expenses', icon: TrendingDown, perms: ['expense:read', 'expense:manage'] },
      { href: '/accounting', label: 'Accounting & Tax', icon: BookOpen, perms: ['accounting:read', 'accounting:manage'] },
      { href: '/financials', label: 'Financials', icon: FileBarChart, perms: ['report:financial:read', 'accounting:read'] },
      { href: '/reports', label: 'Business Intelligence', icon: BarChart3, perms: ['report:generate', 'report:sales:read'] },
    ],
  },
  {
    label: 'Document Studio',
    items: [
      { href: '/documents/studio', label: 'Design Studio', icon: Palette, perms: ['document_template:manage', 'catalogue:read'] },
      { href: '/documents/catalogues', label: 'Product Catalogues', icon: BookOpen, perms: ['catalogue:read'] },
      { href: '/documents/quotations', label: 'Quotations', icon: FileText, perms: ['quotation:read'] },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/audit-logs', label: 'Audit & Security', icon: ShieldCheck, perms: ['audit:read', 'store:manage'] },
      { href: '/notifications', label: 'Notifications', icon: Bell, perms: [] },
      { href: '/subscription', label: 'Subscription', icon: CreditCard, perms: ['store:manage', 'accounting:read'] },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNav = (isCollapsed: boolean) => (
    <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-3.5 space-y-4">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => hasAnyPermission(user, item.perms));
        if (visibleItems.length === 0) return null;
        return (
        <div key={group.label}>
          {!isCollapsed && (
            <div className="px-2.5 mb-1 text-[10px] font-bold uppercase tracking-[0.11em] text-indigo-300/60 whitespace-nowrap">
              {group.label}
            </div>
          )}
          <div className="space-y-0.5">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={clsx(
                    'group relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[12.5px] font-medium whitespace-nowrap transition-all duration-200',
                    isCollapsed && 'justify-center px-2',
                    active
                      ? 'bg-[#5145CD] text-white shadow-md shadow-indigo-950/40'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white',
                  )}
                >
                  <Icon
                    size={16}
                    className={clsx(
                      'shrink-0 transition-transform duration-200',
                      active
                        ? 'text-white'
                        : 'text-indigo-300/75 group-hover:text-white group-hover:scale-105',
                    )}
                  />
                  {!isCollapsed && (
                    <span className="tracking-[-0.01em]">{item.label}</span>
                  )}
                  {active && !isCollapsed && (
                    <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile FAB trigger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="no-print md:hidden fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5145CD] text-white shadow-xl shadow-indigo-900/30 transition-transform active:scale-95"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="animate-drawer relative flex flex-col w-[216px] bg-[#16142F] text-white border-r border-white/10 z-10 shadow-2xl">
            <div className="flex h-16 items-center justify-between px-4 border-b border-white/10">
              <Link
                href="/overview"
                onClick={() => setMobileOpen(false)}
                className="flex items-center"
              >
                <StorlerLogo variant="icon" size={36} showWordmark subtitle="ENTERPRISE" theme="dark" />
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/15 hover:text-white"
                aria-label="Close navigation"
              >
                <X size={16} />
              </button>
            </div>
            {renderNav(false)}
          </aside>
        </div>
      )}

      {/* Desktop Distinct Midnight-Indigo Sidebar — exact fit to longest menu label */}
      <aside
        className={clsx(
          'no-print hidden md:flex flex-col bg-[#16142F] text-white border-r border-indigo-950/60 transition-all duration-300 ease-out shrink-0 h-full overflow-hidden shadow-xl shadow-slate-900/10',
          collapsed ? 'w-[60px]' : 'w-fit',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-3.5 border-b border-white/10">
          {!collapsed ? (
            <Link href="/overview" className="flex items-center pl-1">
              <StorlerLogo variant="icon" size={36} showWordmark subtitle="ENTERPRISE" theme="dark" />
            </Link>
          ) : (
            <Link
              href="/overview"
              className="mx-auto flex items-center justify-center"
              title="Storler Enterprise"
            >
              <StorlerLogo variant="icon" size={36} showWordmark={false} theme="dark" />
            </Link>
          )}

          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/8 text-indigo-200 transition hover:bg-white/15 hover:text-white"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            className="mx-auto mt-3 flex h-8 w-8 items-center justify-center rounded-xl bg-white/8 text-indigo-200 transition hover:bg-white/15 hover:text-white"
            aria-label="Expand sidebar"
          >
            <ChevronLeft size={16} className="rotate-180" />
          </button>
        )}

        {renderNav(collapsed)}

        {!collapsed && (
          <div className="p-3 border-t border-white/10">
            <div className="rounded-xl bg-white/6 border border-white/10 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-indigo-200">
                Storler Enterprise OS
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                POS · Inventory · Studio · BI
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
