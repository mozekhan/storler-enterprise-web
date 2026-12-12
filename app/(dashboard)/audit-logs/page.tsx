'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useBusiness } from '@/lib/BusinessContext';
import { formatDate } from '@/lib/format';
import { ShieldCheck, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function BusinessAuditLogsPage() {
  const { activeBusiness } = useBusiness();
  const [logs, setLogs] = useState<any[]>([]);
  const [integrity, setIntegrity] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [lRes, iRes] = await Promise.all([
        api.get('/admin/logs', { params: { limit: 50 } }),
        api.get('/admin/integrity').catch(() => ({ data: { data: null } })),
      ]);
      setLogs(lRes.data.data?.logs || lRes.data.data || []);
      setIntegrity(iRes.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load business audit logs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Security & Audit Logs</h1>
          <p className="text-sm text-gray-500 mt-1">Tamper-proof SHA-256 activity trail for your business</p>
        </div>
        <button onClick={load} className="btn-secondary text-sm">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {integrity && (
        <div className={`rounded-xl border px-4 py-3 text-sm flex items-center gap-2 ${integrity.valid !== false ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
          <ShieldCheck size={18} />
          <span>Audit Chain Integrity: <strong>{integrity.valid !== false ? 'Verified Intact' : 'Tampering Detected'}</strong></span>
        </div>
      )}
      {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2"><AlertTriangle size={16} /> {error}</div>}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-header">Date</th>
                <th className="table-header">Actor</th>
                <th className="table-header">Action</th>
                <th className="table-header">Resource</th>
                <th className="table-header">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading audit logs…</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No audit records yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l._id}>
                  <td className="table-cell text-xs text-gray-500 whitespace-nowrap">{formatDate(l.timestamp || l.createdAt)}</td>
                  <td className="table-cell font-medium">{l.actorId?.firstName ? `${l.actorId.firstName} ${l.actorId.lastName}` : l.actorRole || 'System'}</td>
                  <td className="table-cell"><span className="badge bg-indigo-50 text-indigo-700">{l.action}</span></td>
                  <td className="table-cell font-mono text-xs">{l.resourceType}</td>
                  <td className="table-cell"><span className="badge bg-gray-100 text-gray-700">{l.severity || 'INFO'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
