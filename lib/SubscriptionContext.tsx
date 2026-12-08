'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from './api';
import { useBusiness } from './BusinessContext';

export interface SubscriptionInfo {
  _id: string;
  status: string;
  provider: string;
  isManualGrant?: boolean;
  planCode?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  trialEnd?: string;
  gracePeriodEnd?: string;
  autoRenew?: boolean;
  createdAt?: string;
}

export interface PlanInfo {
  code: string;
  name: string;
  priceNGN: number;
  priceUSD: number;
  interval: string;
  features: Record<string, boolean>;
  limits: Record<string, number>;
}

interface SubscriptionContextValue {
  subscription: SubscriptionInfo | null;
  plan: PlanInfo | null;
  usage: Record<string, number>;
  loading: boolean;
  error: string;
  isEnterprise: boolean;
  hasFeature: (featureKey: string) => boolean;
  refresh: () => Promise<void>;
}

const FEATURE_ALIASES: Record<string, string> = {
  enterprise_dashboard: 'enterpriseDashboard',
  advanced_reports: 'advancedReports',
  warehouse_management: 'warehouseManagement',
  multi_store: 'multiStore',
  custom_product_fields: 'customProductFields',
  custom_pricing: 'customPricing',
  api_access: 'apiAccess',
  ai_product_studio: 'aiProductStudio',
  product_catalogue: 'productCatalogue',
  catalogue_pdf_export: 'cataloguePdfExport',
  quotation_management: 'quotationManagement',
  quotation_pdf_export: 'quotationPdfExport',
};

const SubscriptionContext = createContext<SubscriptionContextValue>({
  subscription: null,
  plan: null,
  usage: {},
  loading: true,
  error: '',
  isEnterprise: false,
  hasFeature: () => false,
  refresh: async () => {},
});

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { activeBusiness } = useBusiness();
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [plan, setPlan] = useState<PlanInfo | null>(null);
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeBusinessId = activeBusiness?._id ?? null;

  const refresh = useCallback(async () => {
    if (!activeBusinessId) {
      setSubscription(null);
      setPlan(null);
      setUsage({});
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/subscriptions/current');
      const d = res.data?.data || {};
      setSubscription(d.subscription || null);
      setPlan(d.plan || null);
      setUsage(d.usage || {});
    } catch (err: any) {
      setSubscription(null);
      setPlan(null);
      setUsage({});
      setError(err.response?.data?.message || 'Unable to resolve subscription status');
    } finally {
      setLoading(false);
    }
  }, [activeBusinessId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const hasFeature = useCallback(
    (featureKey: string) => {
      if (!subscription || !plan) return false;
      if (!['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(subscription.status)) return false;
      const canonical = FEATURE_ALIASES[featureKey] || featureKey;
      if (plan.features?.[canonical] === true || plan.features?.[featureKey] === true) {
        return true;
      }
      const normCode = String(plan.code || subscription.planCode || '').trim().toUpperCase();
      if (normCode === 'ENTERPRISE' || normCode.startsWith('ENTERPRISE')) {
        const enterpriseDefaults = [
          'enterpriseDashboard',
          'productCatalogue',
          'cataloguePdfExport',
          'quotationManagement',
          'quotationPdfExport',
          'customDocumentTemplates',
          'aiProductStudio',
          'warehouseManagement',
          'multiStore',
          'advancedReports',
          'customProductFields',
          'customPricing',
          'apiAccess',
        ];
        if (enterpriseDefaults.includes(canonical) && plan.features?.[canonical] !== false) {
          return true;
        }
      } else if (normCode === 'PRO' || normCode.startsWith('PRO')) {
        if (canonical === 'aiProductStudio' && plan.features?.[canonical] !== false) {
          return true;
        }
      }
      return false;
    },
    [subscription, plan],
  );

  const isEnterprise = hasFeature('enterpriseDashboard');

  return (
    <SubscriptionContext.Provider
      value={{
        subscription,
        plan,
        usage,
        loading,
        error,
        isEnterprise,
        hasFeature,
        refresh,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export const useSubscription = () => useContext(SubscriptionContext);
