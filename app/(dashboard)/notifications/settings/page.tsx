'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import {
  ArrowLeft,
  Building2,
  User,
  Save,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
} from 'lucide-react';
import { ActionButton } from '@/components/ui/ActionButton';

const USER_CATEGORIES = [
  { key: 'accountUpdates', label: 'Account & Workspace Updates' },
  { key: 'businessActivities', label: 'Business Operations & Large Sales' },
  { key: 'salesSummaries', label: 'Daily / Weekly Sales Summaries' },
  { key: 'inventory', label: 'Inventory & Low-Stock Alerts' },
  { key: 'staffActivities', label: 'Staff & Approval Requests' },
  { key: 'billing', label: 'Subscription & Billing' },
  { key: 'platformAnnouncements', label: 'Platform Announcements' },
  { key: 'productUpdates', label: 'New Features & Product Updates' },
  { key: 'promotions', label: 'Promotions & Special Offers (Marketing)' },
  { key: 'newsletters', label: 'Monthly Newsletters (Marketing)' },
];

export default function NotificationSettingsPage() {
  const { activeBusiness } = useBusiness();
  const currency = activeBusiness?.currency || 'NGN';
  const [tab, setTab] = useState<'business' | 'user'>('business');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [bizSettings, setBizSettings] = useState<any>(null);
  const [bizAllowed, setBizAllowed] = useState(true);
  const [userPref, setUserPref] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, bRes] = await Promise.all([
        api.get('/notifications/preferences', { noCache: true } as any),
        api.get('/notifications/business-settings', { noCache: true } as any).catch((err) => {
          if (err.response?.status === 403) {
            setBizAllowed(false);
            setTab('user');
            return { data: { data: null } };
          }
          throw err;
        }),
      ]);
      setUserPref(uRes.data.data);
      setBizSettings(bRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load notification settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const handleSaveBusiness = async () => {
    if (!bizSettings) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await api.put('/notifications/business-settings', bizSettings);
      setBizSettings(res.data.data);
      setNotice('Business notification settings & routing rules saved.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save business notification settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUser = async () => {
    if (!userPref) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await api.put('/notifications/preferences', {
        categoryPreferences: userPref.categoryPreferences,
        channelPreferences: userPref.channelPreferences,
        marketingConsent: userPref.marketingConsent,
      });
      setUserPref(res.data.data);
      setNotice('Personal notification preferences saved.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  const addBusinessRecipient = () => {
    const email = prompt('Enter authorized recipient email:');
    if (!email || !email.includes('@')) return;
    const name = prompt('Enter recipient name (optional):') || '';
    setBizSettings((prev: any) => ({
      ...prev,
      additionalRecipients: [
        ...(prev?.additionalRecipients || []),
        { email: email.trim().toLowerCase(), name, categories: ['OPERATIONS', 'SECURITY', 'BILLING'], isActive: true },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/notifications" className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Notification Settings & Preferences</h1>
            <p className="text-sm text-gray-500">
              Configure business alert thresholds, role routing, and personal delivery channels
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <div className="flex gap-2 border-b border-gray-200 pb-2">
        {bizAllowed && (
          <button
            type="button"
            onClick={() => setTab('business')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold ${
              tab === 'business' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-700'
            }`}
          >
            <Building2 size={15} /> Business Settings & Routing
          </button>
        )}
        <button
          type="button"
          onClick={() => setTab('user')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold ${
            tab === 'user' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <User size={15} /> My Preferences
        </button>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-gray-400">Loading settings…</div>
      ) : (
        <>
          {tab === 'business' && bizSettings && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card p-6 space-y-4">
                  <h2 className="font-bold text-gray-900">Official Recipients</h2>
                  <div>
                    <label className="label">Official Business Notification Email</label>
                    <input
                      type="email"
                      className="input"
                      value={bizSettings.officialEmail || ''}
                      onChange={(e) => setBizSettings({ ...bizSettings, officialEmail: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600 uppercase">Additional Authorized Recipients</span>
                      <button type="button" onClick={addBusinessRecipient} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                        <Plus size={14} /> Add Recipient
                      </button>
                    </div>
                    {(bizSettings.additionalRecipients || []).map((r: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg text-xs">
                        <div>
                          <div className="font-semibold text-gray-900">{r.email}</div>
                          {r.name && <div className="text-gray-500">{r.name}</div>}
                        </div>
                        <ActionButton
                          variant="delete"
                          title="Remove Recipient"
                          onClick={() =>
                            setBizSettings({
                              ...bizSettings,
                              additionalRecipients: bizSettings.additionalRecipients.filter((_: any, i: number) => i !== idx),
                            })
                          }
                        >
                          <Trash2 size={16} />
                        </ActionButton>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card p-6 space-y-4">
                  <h2 className="font-bold text-gray-900">Operational Alert Thresholds</h2>
                  <p className="text-xs text-gray-500">
                    Ordinary daily sales do not spam your inbox — only transactions crossing these thresholds trigger email alerts.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Large Transaction ({currency})</label>
                      <input
                        type="number"
                        className="input"
                        value={bizSettings.thresholds?.largeTransactionAmount ?? 500000}
                        onChange={(e) =>
                          setBizSettings({
                            ...bizSettings,
                            thresholds: { ...bizSettings.thresholds, largeTransactionAmount: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label">Unusual Discount (%)</label>
                      <input
                        type="number"
                        className="input"
                        value={bizSettings.thresholds?.unusualDiscountPercent ?? 20}
                        onChange={(e) =>
                          setBizSettings({
                            ...bizSettings,
                            thresholds: { ...bizSettings.thresholds, unusualDiscountPercent: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="label">Low Stock Threshold</label>
                      <input
                        type="number"
                        className="input"
                        value={bizSettings.thresholds?.lowStockThreshold ?? 10}
                        onChange={(e) =>
                          setBizSettings({
                            ...bizSettings,
                            thresholds: { ...bizSettings.thresholds, lowStockThreshold: Number(e.target.value) },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button onClick={handleSaveBusiness} disabled={saving} className="btn-primary text-sm">
                      <Save size={15} /> {saving ? 'Saving…' : 'Save Business Settings'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'user' && userPref && (
            <div className="space-y-4">
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4 text-xs text-indigo-900 flex items-start gap-2">
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-indigo-600" />
                <div>
                  <strong>Mandatory Security Policy:</strong> Account security alerts, password resets, and email verification notices are always delivered and cannot be disabled.
                </div>
              </div>

              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="table-header">Notification Category</th>
                      <th className="table-header text-center">Email</th>
                      <th className="table-header text-center">In-App</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {USER_CATEGORIES.map((c) => {
                      const val = userPref.categoryPreferences?.[c.key] || { email: true, inApp: true };
                      return (
                        <tr key={c.key}>
                          <td className="table-cell font-medium text-gray-900">{c.label}</td>
                          <td className="table-cell text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(val.email)}
                              onChange={(e) =>
                                setUserPref({
                                  ...userPref,
                                  categoryPreferences: {
                                    ...userPref.categoryPreferences,
                                    [c.key]: { ...val, email: e.target.checked },
                                  },
                                })
                              }
                            />
                          </td>
                          <td className="table-cell text-center">
                            <input
                              type="checkbox"
                              checked={Boolean(val.inApp)}
                              onChange={(e) =>
                                setUserPref({
                                  ...userPref,
                                  categoryPreferences: {
                                    ...userPref.categoryPreferences,
                                    [c.key]: { ...val, inApp: e.target.checked },
                                  },
                                })
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={Boolean(userPref.marketingConsent?.granted)}
                    onChange={(e) =>
                      setUserPref({
                        ...userPref,
                        marketingConsent: { ...(userPref.marketingConsent || {}), granted: e.target.checked },
                      })
                    }
                  />
                  I opt in to receive Storler newsletters, business tips, and promotional offers
                </label>
                <button onClick={handleSaveUser} disabled={saving} className="btn-primary text-sm">
                  <Save size={15} /> {saving ? 'Saving…' : 'Save My Preferences'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
