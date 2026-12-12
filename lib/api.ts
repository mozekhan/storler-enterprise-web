import axios from 'axios';

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 30000,
});

// Best-practice LRU + sessionStorage GET cache for unchanged recently viewed pages
// Automatically invalidated on any mutating request (POST/PUT/PATCH/DELETE) or context switch
const inflightGets = new Map<string, Promise<any>>();
const getResponseCache = new Map<string, { data: any; expiresAt: number }>();
const GET_CACHE_TTL_MS = 60 * 1000; // 60s cache for recently viewed unchanged pages
const MAX_CACHE_ENTRIES = 200;
const SESSION_CACHE_PREFIX = 'storler_ent_cache:';
const NO_CACHE_PREFIXES = ['/auth/', '/notifications', '/enterprise/notifications'];

export function clearApiCache() {
  getResponseCache.clear();
  if (typeof window !== 'undefined') {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith(SESSION_CACHE_PREFIX)) toRemove.push(k);
      }
      toRemove.forEach((k) => sessionStorage.removeItem(k));
    } catch {}
  }
}

const rawGet = api.get.bind(api);
api.get = ((url: string, config?: any) => {
  if (
    config?.responseType === 'blob' ||
    config?.responseType === 'arraybuffer' ||
    config?.noCache ||
    NO_CACHE_PREFIXES.some((p) => url.startsWith(p))
  ) {
    return rawGet(url, config);
  }
  const bizId = typeof window !== 'undefined' ? localStorage.getItem('activeBusinessId') || '' : '';
  const storeId = typeof window !== 'undefined' ? localStorage.getItem('activeStoreId') || '' : '';
  const paramStr = config?.params ? JSON.stringify(config.params) : '';
  const key = `${bizId}|${storeId}|${url}|${paramStr}`;
  const now = Date.now();

  const cached = getResponseCache.get(key);
  if (cached && cached.expiresAt > now) {
    // LRU touch
    getResponseCache.delete(key);
    getResponseCache.set(key, cached);
    return Promise.resolve(cached.data);
  }

  // Fallback to sessionStorage for recently viewed pages across soft reloads
  if (typeof window !== 'undefined') {
    try {
      const storedRaw = sessionStorage.getItem(`${SESSION_CACHE_PREFIX}${key}`);
      if (storedRaw) {
        const parsed = JSON.parse(storedRaw);
        if (parsed && parsed.expiresAt > now && parsed.payload) {
          const hydrated = { data: parsed.payload, status: 200, statusText: 'OK', headers: {}, config: config || {} };
          getResponseCache.set(key, { data: hydrated, expiresAt: parsed.expiresAt });
          return Promise.resolve(hydrated);
        } else {
          sessionStorage.removeItem(`${SESSION_CACHE_PREFIX}${key}`);
        }
      }
    } catch {}
  }

  const existing = inflightGets.get(key);
  if (existing) {
    return existing;
  }

  const reqPromise = rawGet(url, config)
    .then((res) => {
      if (getResponseCache.size >= MAX_CACHE_ENTRIES) {
        getResponseCache.delete(getResponseCache.keys().next().value as string);
      }
      const expiresAt = Date.now() + GET_CACHE_TTL_MS;
      getResponseCache.set(key, { data: res, expiresAt });
      if (typeof window !== 'undefined' && res?.data) {
        try {
          const serialized = JSON.stringify({ payload: res.data, expiresAt });
          if (serialized.length < 180_000) {
            sessionStorage.setItem(`${SESSION_CACHE_PREFIX}${key}`, serialized);
          }
        } catch {}
      }
      return res;
    })
    .finally(() => {
      inflightGets.delete(key);
    });

  inflightGets.set(key, reqPromise);
  return reqPromise;
}) as typeof api.get;

api.interceptors.request.use((config) => {
  if (config.method && config.method.toLowerCase() !== 'get') {
    clearApiCache();
  }
  if (typeof window !== 'undefined') {
    const businessId = localStorage.getItem('activeBusinessId');
    if (businessId) config.headers['X-Business-Id'] = businessId;
    const storeId = localStorage.getItem('activeStoreId');
    if (storeId) config.headers['X-Store-Id'] = storeId;
  }
  return config;
});

let refreshing: Promise<void> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retry = true;
      try {
        if (!refreshing) {
          refreshing = axios
            .post(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
            .then(() => { refreshing = null; })
            .catch((e) => { refreshing = null; throw e; });
        }
        await refreshing;
        return api(original);
      } catch {
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
