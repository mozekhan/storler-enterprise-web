'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { useBusiness } from '@/lib/BusinessContext';
import { SubscriptionProvider, useSubscription } from '@/lib/SubscriptionContext';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { TopBar } from '@/components/dashboard/TopBar';

function EnterprisePlanGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { loading, isEnterprise, plan, subscription } = useSubscription();

  useEffect(() => {
    if (!loading && !isEnterprise) {
      const planCode = encodeURIComponent(plan?.code || subscription?.planCode || 'FREE');
      const status = encodeURIComponent(subscription?.status || 'INACTIVE');
      router.replace(`/upgrade?plan=${planCode}&status=${status}`);
    }
  }, [loading, isEnterprise, plan, subscription, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-[#F4F5FA]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#5145CD] border-t-transparent" />
        <p className="text-xs font-medium text-slate-500">Verifying Enterprise subscription…</p>
      </div>
    );
  }

  if (!isEnterprise) {
    return null;
  }

  return <>{children}</>;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { loading: bizLoading } = useBusiness();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || (user && bizLoading)) {
    return (
      <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-[#F4F5FA]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#5145CD] border-t-transparent" />
        <p className="text-xs font-medium text-slate-500">Loading your enterprise workspace…</p>
      </div>
    );
  }
  if (!user) return null;

  return (
    <SubscriptionProvider>
      <EnterprisePlanGuard>
        <div className="enterprise-shell flex h-dvh w-full max-w-full overflow-hidden bg-[#F4F5FA]">
          <Sidebar />
          <div className="enterprise-content flex-1 flex flex-col min-w-0 h-full overflow-hidden max-w-full">
            <TopBar />
            <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-5 lg:p-6 min-w-0 max-w-full animate-page-in">{children}</main>
          </div>
        </div>
      </EnterprisePlanGuard>
    </SubscriptionProvider>
  );
}
