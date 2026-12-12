'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Crown,
  Smartphone,
  Download,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  LogOut,
  Globe,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { StorlerLogo } from '@/components/ui/StorlerLogo';
import { useAuth } from '@/lib/AuthContext';
import { useBusiness } from '@/lib/BusinessContext';
import api from '@/lib/api';

const PUBLIC_WEB_URL = (
  process.env.NEXT_PUBLIC_PUBLIC_WEB_URL ||
  process.env.NEXT_PUBLIC_UPGRADE_URL ||
  'https://storler-public-web.vercel.app'
).replace(/\/$/, '');

const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_ANDROID_PLAY_URL ||
  process.env.NEXT_PUBLIC_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.storler';
const APP_STORE_URL =
  process.env.NEXT_PUBLIC_IOS_APP_URL ||
  process.env.NEXT_PUBLIC_APP_STORE_URL ||
  'https://apps.apple.com/app/storler';
const DIRECT_APK_URL =
  process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL ||
  process.env.NEXT_PUBLIC_DIRECT_APK_URL ||
  `${PUBLIC_WEB_URL}/downloads/storler.apk`;

function EnterpriseUpgradeGateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout } = useAuth();
  const { businesses, activeBusiness, switchBusiness } = useBusiness();

  const [planCode, setPlanCode] = useState(
    (searchParams.get('plan') || 'FREE').toUpperCase(),
  );
  const [status, setStatus] = useState(
    (searchParams.get('status') || 'ACTIVE').toUpperCase(),
  );
  const [checking, setChecking] = useState(false);
  const [switching, setSwitching] = useState(false);

  const userName = user?.firstName || user?.email?.split('@')[0] || '';

  const recheckEntitlement = async () => {
    setChecking(true);
    try {
      const res = await api.get('/subscriptions/current');
      const d = res.data?.data || {};
      const sub = d.subscription || {};
      const plan = d.plan || {};
      const code = String(plan.code || sub.planCode || 'FREE').toUpperCase();
      const st = String(sub.status || 'EXPIRED').toUpperCase();
      setPlanCode(code);
      setStatus(st);
      const isEnterpriseActive =
        ['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(st) &&
        (plan.features?.enterpriseDashboard === true ||
          code === 'ENTERPRISE' ||
          code.startsWith('ENTERPRISE'));
      if (isEnterpriseActive) {
        router.replace('/overview');
      }
    } catch {
      // Remain on gate page
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (user) {
      recheckEntitlement();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeBusiness?._id]);

  const handleSwitchBusiness = async (nextBizId: string) => {
    if (!nextBizId || nextBizId === activeBusiness?._id) return;
    setSwitching(true);
    try {
      await switchBusiness(nextBizId);
      await recheckEntitlement();
    } finally {
      setSwitching(false);
    }
  };

  const isExpired = status === 'EXPIRED' || status === 'CANCELLED';
  const upgradeHref = `${PUBLIC_WEB_URL}/#pricing`;

  const renderDownloadBtn = (
    label: string,
    sublabel: string,
    url: string,
    { primary = false, isApk = false }: { primary?: boolean; isApk?: boolean } = {},
  ) => (
    <a
      href={url}
      download={isApk ? 'storler.apk' : undefined}
      target={isApk ? undefined : '_blank'}
      rel={isApk ? undefined : 'noopener noreferrer'}
      className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 transition ${
        primary
          ? 'bg-[#5145CD] text-white hover:bg-[#4035B5] shadow-md shadow-indigo-200'
          : 'border border-gray-200 bg-white text-gray-900 hover:border-indigo-300 hover:bg-indigo-50/40'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            primary ? 'bg-white/15' : 'bg-indigo-50 text-[#5145CD]'
          }`}
        >
          <Download size={17} />
        </div>
        <div className="text-left">
          <div className="text-sm font-bold leading-tight">{label}</div>
          <div className="text-[11px] opacity-80">{sublabel}</div>
        </div>
      </div>
      <ArrowRight size={15} className="shrink-0 opacity-80" />
    </a>
  );

  return (
    <main className="min-h-screen bg-[#F7F7FF] text-[#172033]">
      {/* Single Clean Gate Header */}
      <header className="border-b border-indigo-100/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3.5">
          <StorlerLogo
            variant="icon"
            size={34}
            showWordmark
            subtitle="ENTERPRISE PORTAL"
            theme="light"
          />

          <div className="flex items-center gap-2.5">
            {businesses.length > 1 && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 px-2.5 py-1.5">
                <Building2 size={14} className="text-[#5145CD] shrink-0" />
                <select
                  aria-label="Switch business"
                  disabled={switching}
                  value={activeBusiness?._id || ''}
                  onChange={(e) => handleSwitchBusiness(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-gray-800 focus:outline-none cursor-pointer"
                >
                  {businesses.map((b: any) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace('/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5145CD]">
            <Globe size={13} />
            Current Plan: {planCode} {isExpired ? `(${status})` : ''}
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            {userName ? `Hi ${userName}, ` : ''}
            {isExpired
              ? 'Your Enterprise subscription has expired'
              : 'Enterprise Web Portal requires an Enterprise Plan'}
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-600 sm:text-base">
            {activeBusiness?.name ? (
              <>
                Your workspace <strong>{activeBusiness.name}</strong> is currently on the{' '}
                <strong>{planCode}</strong> plan.{' '}
              </>
            ) : null}
            {isExpired
              ? 'Renew your Enterprise plan to restore full web portal access, or use the Storler Mobile App to view your records.'
              : 'Upgrade to Enterprise to unlock the multi-store Web Dashboard, Accounting, Procurement, Catalogues & Quotations—or download the Storler Mobile App to operate your business on your current plan.'}
          </p>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={recheckEntitlement}
              disabled={checking || switching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5145CD] hover:bg-indigo-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={13} className={checking || switching ? 'animate-spin' : ''} />
              {checking || switching ? 'Checking subscription…' : 'Already upgraded? Refresh status'}
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Option 1: Upgrade to Enterprise */}
          <div className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-br from-[#17152F] to-[#262052] p-6 text-white shadow-xl sm:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
                <Crown size={14} />
                Recommended for Multi-Store Teams
              </div>
              <h2 className="mt-4 text-2xl font-extrabold">
                Upgrade to Storler Enterprise
              </h2>
              <p className="mt-2 text-xs leading-6 text-indigo-100 sm:text-sm">
                Unlock unlimited stores, warehouses, staff RBAC, Universal Pricing Engine,
                PDF Catalogues &amp; Quotations, AI Product Studio, and the Enterprise Web Portal.
              </p>

              <ul className="mt-5 space-y-2.5 text-xs text-indigo-100 sm:text-sm">
                {[
                  'Full Enterprise Web Dashboard for owners & admins',
                  'Universal Pricing Engine (custom lists, tiers, contracts & approvals)',
                  'Multi-store & multi-warehouse management with transfers',
                  'Double-entry Accounting, Procurement & AI Business Intelligence',
                  'Branded PDF Catalogues, Quotations & 500 AI Studio enhancements/mo',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7">
              <a
                href={upgradeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-md transition hover:bg-emerald-400"
              >
                <Crown size={16} />
                Upgrade to Enterprise Plan
                <ArrowRight size={16} />
              </a>
            </div>
          </div>

          {/* Option 2: Download Mobile App (Live Links) */}
          <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <Smartphone size={14} />
                Included on Your {planCode} Plan
              </div>
              <h2 className="mt-4 text-2xl font-extrabold text-gray-900">
                Operate on the Storler Mobile App
              </h2>
              <p className="mt-2 text-xs leading-6 text-gray-600 sm:text-sm">
                All Free, Basic, and Pro plans run smoothly on the Storler Mobile App—including
                mobile POS checkout, QR verification, Bluetooth thermal printing, inventory, and reports.
              </p>

              <div className="mt-6 space-y-3">
                {renderDownloadBtn('Download Direct Android APK', 'Install directly on Android right now', DIRECT_APK_URL, { primary: true, isApk: true })}
                {renderDownloadBtn('Google Play Store', 'For Android phones & tablets', PLAY_STORE_URL)}
                {renderDownloadBtn('Apple App Store', 'For iPhone & iPad', APP_STORE_URL)}
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <ShieldCheck size={15} className="shrink-0 text-emerald-600" />
              <span>Your business data and transactions stay synced securely across devices.</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function EnterpriseUpgradeGatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F7F7FF]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#5145CD] border-t-transparent" />
        </div>
      }
    >
      <EnterpriseUpgradeGateContent />
    </Suspense>
  );
}
