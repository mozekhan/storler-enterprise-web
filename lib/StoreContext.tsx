'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from './api';
import { useBusiness } from './BusinessContext';

export interface StoreItem {
  _id: string;
  name: string;
  code?: string;
  address?: string | Record<string, any>;
  phone?: string;
  isActive: boolean;
}

interface StoreContextValue {
  stores: StoreItem[];
  activeStore: StoreItem | null;
  activeStoreId: string | null;
  loading: boolean;
  setActiveStore: (store: StoreItem) => void;
  refreshStores: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  stores: [],
  activeStore: null,
  activeStoreId: null,
  loading: false,
  setActiveStore: () => {},
  refreshStores: async () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { activeBusiness } = useBusiness();
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [activeStore, setActiveStoreState] = useState<StoreItem | null>(null);
  const [loading, setLoading] = useState(false);

  const setActiveStore = useCallback((store: StoreItem) => {
    setActiveStoreState(store);
    if (typeof window !== 'undefined') {
      localStorage.setItem('activeStoreId', store._id);
    }
  }, []);

  const activeBusinessId = activeBusiness?._id ?? null;

  const refreshStores = useCallback(async () => {
    if (!activeBusinessId) {
      setStores([]);
      setActiveStoreState(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/stores', { params: { limit: 100 } });
      const list: StoreItem[] = res.data.data?.stores || res.data.data || [];
      setStores(list);
      const savedId = typeof window !== 'undefined' ? localStorage.getItem('activeStoreId') : null;
      const found = savedId ? list.find((s) => s._id === savedId) : null;
      const pick = found || list.find((s) => s.isActive) || list[0] || null;
      if (pick) {
        setActiveStore(pick);
      } else {
        setActiveStoreState(null);
        if (typeof window !== 'undefined') localStorage.removeItem('activeStoreId');
      }
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  }, [activeBusinessId, setActiveStore]);

  useEffect(() => {
    refreshStores();
  }, [refreshStores]);

  return (
    <StoreContext.Provider
      value={{
        stores,
        activeStore,
        activeStoreId: activeStore?._id ?? null,
        loading,
        setActiveStore,
        refreshStores,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
