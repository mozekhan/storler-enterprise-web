// lib/BusinessContext.tsx
'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from './api';
import { useAuth } from './AuthContext';

interface Business {
  _id: string;
  name: string;
  slug: string;
  currency: string;
  role: string;
  isCurrent: boolean;
}

interface BusinessContextValue {
  businesses: Business[];
  activeBusiness: Business | null;
  loading: boolean;
  switchBusiness: (businessId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const BusinessContext = createContext<BusinessContextValue>({
  businesses: [],
  activeBusiness: null,
  loading: true,
  switchBusiness: async () => {},
  refresh: async () => {},
});

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusiness, setActiveBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setBusinesses([]);
      setActiveBusiness(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/enterprise/businesses');
      const list: Business[] = res.data.data || [];
      setBusinesses(list);

      // Pick the active business: localStorage preference, else the
      // isCurrent flag from the backend, else the first
      const stored = typeof window !== 'undefined'
        ? localStorage.getItem('activeBusinessId')
        : null;
      const pick = list.find((b) => String(b._id) === stored)
        || list.find((b) => b.isCurrent)
        || list[0]
        || null;

      setActiveBusiness(pick);
      if (pick && typeof window !== 'undefined') {
        localStorage.setItem('activeBusinessId', String(pick._id));
      }
    } catch (err) {
      console.error('[BusinessContext] refresh failed:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchBusiness = useCallback(async (businessId: string) => {
    try {
      const res = await api.post('/enterprise/switch-business', { businessId });
      const business = businesses.find((b) => b._id === businessId);
      if (business) {
        setActiveBusiness(business);
        if (typeof window !== 'undefined') {
          localStorage.setItem('activeBusinessId', businessId);
          localStorage.removeItem('activeStoreId');
        }
      }
    } catch (err) {
      console.error('[BusinessContext] switch failed:', err);
      throw err;
    }
  }, [businesses]);

  return (
    <BusinessContext.Provider value={{ businesses, activeBusiness, loading, switchBusiness, refresh }}>
      {children}
    </BusinessContext.Provider>
  );
}

export const useBusiness = () => useContext(BusinessContext);