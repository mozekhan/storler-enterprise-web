'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';
import { StorlerLogo } from '@/components/ui/StorlerLogo';
import api from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await login(email, password);
    if (result.success) {
      try {
        const subRes = await api.get('/subscriptions/current');
        const d = subRes.data?.data || {};
        const sub = d.subscription || {};
        const plan = d.plan || {};
        const code = String(plan.code || sub.planCode || 'FREE').toUpperCase();
        const status = String(sub.status || 'INACTIVE').toUpperCase();
        const isEnterpriseActive =
          ['ACTIVE', 'TRIAL', 'PAST_DUE'].includes(status) &&
          (plan.features?.enterpriseDashboard === true ||
            code === 'ENTERPRISE' ||
            code.startsWith('ENTERPRISE'));
        setLoading(false);
        if (!isEnterpriseActive) {
          router.replace(
            `/upgrade?plan=${encodeURIComponent(code)}&status=${encodeURIComponent(status)}`,
          );
          return;
        }
      } catch {
        // Fallback: DashboardLayout EnterprisePlanGuard will enforce the gate
      }
      setLoading(false);
      router.push('/');
    } else {
      setLoading(false);
      setError(result.error || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8 flex flex-col items-center">
          <StorlerLogo variant="icon" size={52} showWordmark={false} theme="light" className="mb-3" />
          <h1 className="text-3xl font-bold text-gray-900">Storler Enterprise</h1>
          <p className="text-sm text-gray-500 mt-2">Sign in to manage your business</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-8 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="label">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-500">
          Enterprise Dashboard access requires an active Enterprise subscription.
        </p>
      </div>
    </div>
  );
}