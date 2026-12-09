'use client';
import { useEffect, useState, useCallback } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import { useStore } from '@/lib/StoreContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import { ActionButton, ActionButtonGroup } from '@/components/ui/ActionButton';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import {
  Users,
  Search,
  Mail,
  Phone,
  Shield,
  Store,
  Plus,
  Eye,
  Edit3,
  Power,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  membershipRole: string;
  isActive: boolean;
  lastLogin: string | null;
  storeAccess: { _id: string; name: string; code: string }[];
  storeId?: any;
}

const ASSIGNABLE_ROLES = [
  'ADMIN',
  'SALES_MANAGER',
  'SALES_ATTENDANT',
  'FINANCE_MANAGER',
  'FINANCE_CASHIER',
  'WAREHOUSE_MANAGER',
  'WAREHOUSE_STAFF',
];

const ALL_ROLES = ['BUSINESS_OWNER', 'SUPER_ADMIN', ...ASSIGNABLE_ROLES];

const ROLE_COLORS: Record<string, string> = {
  BUSINESS_OWNER: 'bg-purple-100 text-purple-700',
  SUPER_ADMIN: 'bg-purple-100 text-purple-700',
  ADMIN: 'bg-blue-100 text-blue-700',
  SALES_MANAGER: 'bg-green-100 text-green-700',
  SALES_ATTENDANT: 'bg-teal-100 text-teal-700',
  FINANCE_MANAGER: 'bg-indigo-100 text-indigo-700',
  FINANCE_CASHIER: 'bg-cyan-100 text-cyan-700',
  WAREHOUSE_MANAGER: 'bg-amber-100 text-amber-700',
  WAREHOUSE_STAFF: 'bg-yellow-100 text-yellow-700',
};

export default function StaffPage() {
  const { activeBusiness } = useBusiness();
  const { stores } = useStore();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [storeFilter, setStoreFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });

  const [viewing, setViewing] = useState<StaffMember | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'SALES_ATTENDANT',
    storeId: '',
    isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (storeFilter !== 'all') params.storeId = storeFilter;
      const res = await api.get('/enterprise/staff', { params });
      const rows: StaffMember[] = res.data.data.staff || [];
      setStaff(
        storeFilter === 'all'
          ? rows
          : rows.filter((s) => !s.storeAccess?.length || s.storeAccess.some((st) => st._id === storeFilter)),
      );
      const pg = res.data.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load staff members');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, storeFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, storeFilter]);

  useEffect(() => {
    if (activeBusiness) {
      const t = setTimeout(load, 200);
      return () => clearTimeout(t);
    }
  }, [activeBusiness, load]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      role: 'SALES_ATTENDANT',
      storeId: stores?.[0]?._id || '',
      isActive: true,
    });
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const openEdit = (member: StaffMember) => {
    setEditing(member);
    setForm({
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      email: member.email || '',
      phone: member.phone || '',
      password: '',
      role: ASSIGNABLE_ROLES.includes(member.role) ? member.role : 'ADMIN',
      storeId: member.storeAccess?.[0]?._id || member.storeId?._id || member.storeId || stores?.[0]?._id || '',
      isActive: member.isActive !== false,
    });
    setViewing(null);
    setFormOpen(true);
    setError('');
    setNotice('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (editing) {
        await api.put(`/users/${editing._id}`, {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim() || undefined,
          role: form.role,
          storeId: form.storeId || undefined,
          isActive: form.isActive,
        });
        setNotice(`Updated ${form.firstName} ${form.lastName}.`);
      } else {
        if (!form.password || form.password.length < 8) {
          setError('Password must be at least 8 characters.');
          setSaving(false);
          return;
        }
        await api.post('/users', {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim() || undefined,
          password: form.password,
          role: form.role,
          storeId: form.storeId || undefined,
        });
        setNotice(`Added ${form.firstName} ${form.lastName} to your team.`);
      }
      setFormOpen(false);
      setEditing(null);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save staff member');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member: StaffMember) => {
    if (member.role === 'BUSINESS_OWNER' || member.membershipRole === 'OWNER') return;
    setBusyId(member._id);
    setError('');
    setNotice('');
    try {
      await api.put(`/users/${member._id}`, { isActive: !member.isActive });
      setNotice(`${member.firstName} ${member.lastName} ${member.isActive ? 'deactivated' : 'reactivated'}.`);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update staff status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (member: StaffMember) => {
    if (member.role === 'BUSINESS_OWNER' || member.membershipRole === 'OWNER') return;
    if (!confirm(`Delete staff member "${member.firstName} ${member.lastName}"? This cannot be undone.`)) return;
    setBusyId(member._id);
    setError('');
    setNotice('');
    try {
      await api.delete(`/users/${member._id}`);
      setNotice(`Deleted ${member.firstName} ${member.lastName}.`);
      if (viewing?._id === member._id) setViewing(null);
      load();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete staff member');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Staff & Access</h1>
          <p className="text-sm text-gray-500 mt-1">Add, edit, activate/deactivate, and manage team permissions</p>
        </div>
        <button onClick={openAdd} className="btn-primary text-sm">
          <Plus size={16} /> Add Staff Member
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            className="input pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <StoreFilterSelect value={storeFilter} onChange={setStoreFilter} allLabel="All Stores" />
        <select className="input w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading…</div>
        ) : staff.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">No staff members found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-header">Staff Member</th>
                  <th className="table-header">Contact</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Store Access</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Last Login</th>
                  <th className="table-header text-right whitespace-nowrap min-w-[200px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => {
                  const isOwner = s.role === 'BUSINESS_OWNER' || s.membershipRole === 'OWNER';
                  return (
                    <tr key={s._id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                      <td className="table-cell font-medium text-gray-900">
                        {s.firstName} {s.lastName}
                      </td>
                      <td className="table-cell text-xs text-gray-600">
                        <div className="flex items-center gap-1"><Mail size={12} /> {s.email}</div>
                        {s.phone && <div className="flex items-center gap-1 mt-0.5 text-gray-400"><Phone size={12} /> {s.phone}</div>}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${ROLE_COLORS[s.role] || 'bg-gray-100 text-gray-700'}`}>
                          {s.role.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="table-cell text-xs text-gray-600">
                        {s.storeAccess?.length > 0
                          ? s.storeAccess.map((st) => st.name).join(', ')
                          : 'All Stores'}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {s.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="table-cell text-xs text-gray-500">
                        {s.lastLogin ? formatDate(s.lastLogin) : 'Never'}
                      </td>
                      <td className="table-cell text-right whitespace-nowrap">
                        <ActionButtonGroup>
                          <ActionButton
                            variant="view"
                            onClick={() => setViewing(s)}
                            title="View Details"
                          >
                            <Eye size={18} />
                          </ActionButton>
                          {!isOwner && (
                            <>
                              <ActionButton
                                variant="edit"
                                onClick={() => openEdit(s)}
                                title="Edit Staff"
                              >
                                <Edit3 size={18} />
                              </ActionButton>
                              <ActionButton
                                variant={s.isActive ? 'deactivate' : 'activate'}
                                onClick={() => handleToggleActive(s)}
                                loading={busyId === s._id}
                                title={s.isActive ? 'Deactivate Staff' : 'Activate Staff'}
                              >
                                <Power size={18} />
                              </ActionButton>
                              <ActionButton
                                variant="delete"
                                onClick={() => handleDelete(s)}
                                loading={busyId === s._id}
                                title="Delete Staff"
                              >
                                <Trash2 size={18} />
                              </ActionButton>
                            </>
                          )}
                        </ActionButtonGroup>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          totalPages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
        />
      </div>

      {/* View Staff Detail Modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h3 className="font-bold text-gray-900">Staff Member Details</h3>
              <button onClick={() => setViewing(null)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-bold text-gray-900">{viewing.firstName} {viewing.lastName}</div>
                  <div className="text-xs text-gray-500">{viewing.email}</div>
                </div>
                <span className={`badge ${viewing.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {viewing.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="text-gray-500 flex items-center gap-1"><Shield size={12} /> Role</div>
                  <div className="font-semibold text-gray-900 mt-1">{viewing.role.replace(/_/g, ' ')}</div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                  <div className="text-gray-500 flex items-center gap-1"><Phone size={12} /> Phone</div>
                  <div className="font-semibold text-gray-900 mt-1">{viewing.phone || '—'}</div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 col-span-2">
                  <div className="text-gray-500 flex items-center gap-1"><Store size={12} /> Assigned Stores</div>
                  <div className="font-semibold text-gray-900 mt-1">
                    {viewing.storeAccess?.length > 0
                      ? viewing.storeAccess.map((st) => `${st.name}${st.code ? ` (${st.code})` : ''}`).join(', ')
                      : 'All Stores'}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                {viewing.role !== 'BUSINESS_OWNER' && viewing.membershipRole !== 'OWNER' && (
                  <button onClick={() => openEdit(viewing)} className="btn-primary text-xs">
                    <Edit3 size={14} /> Edit Staff
                  </button>
                )}
                <button onClick={() => setViewing(null)} className="btn-secondary text-xs">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
              <h3 className="font-bold text-gray-900">{editing ? 'Edit Staff Member' : 'Add Staff Member'}</h3>
              <button onClick={() => setFormOpen(false)} className="p-1.5 rounded-lg hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">First Name *</label>
                  <input className="input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="e.g. Jane" />
                </div>
                <div>
                  <label className="label">Last Name *</label>
                  <input className="input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="e.g. Doe" />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Email Address *</label>
                  <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@company.com" />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+234..." />
                </div>
                <div>
                  <label className="label">Role *</label>
                  <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Assigned Store</label>
                  <select className="input" value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })}>
                    <option value="">All / Business-wide</option>
                    {stores.map((st) => (
                      <option key={st._id} value={st._id}>{st.name} {st.code ? `(${st.code})` : ''}</option>
                    ))}
                  </select>
                </div>
                {!editing && (
                  <div className="sm:col-span-2">
                    <label className="label">Temporary Password *</label>
                    <input
                      className="input"
                      type="password"
                      required
                      minLength={8}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Min 8 characters (uppercase, lowercase, number, symbol)"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary text-sm">
                  {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
