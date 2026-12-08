'use client';
import { useEffect, useState } from 'react';
import { useBusiness } from '@/lib/BusinessContext';
import StoreFilterSelect from '@/components/dashboard/StoreFilterSelect';
import Pagination from '@/components/ui/Pagination';
import api from '@/lib/api';
import { formatDate } from '@/lib/format';
import { Users, Search, Mail, Phone, Shield, Store } from 'lucide-react';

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
}

const ROLES = [
  'BUSINESS_OWNER', 'SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER', 'SALES_ATTENDANT',
  'FINANCE_MANAGER', 'FINANCE_CASHIER', 'WAREHOUSE_MANAGER', 'WAREHOUSE_STAFF',
];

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
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [storeFilter, setStoreFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [selected, setSelected] = useState<StaffMember | null>(null);

  const load = async () => {
    setLoading(true);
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
    } catch (err) {
      console.error('[staff]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, storeFilter]);

  useEffect(() => {
    if (activeBusiness) {
      const t = setTimeout(load, 250);
      return () => clearTimeout(t);
    }
  }, [activeBusiness, page, search, roleFilter, storeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Staff & Access</h1>
        <p className="text-sm text-gray-500 mt-1">Employee directory and role management</p>
      </div>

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
          {ROLES.map((r) => (
            <option key={r} value={r}>{r.replace('_', ' ')}</option>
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
                  <th className="table-header">Name</th>
                  <th className="table-header">Email</th>
                  <th className="table-header">Role</th>
                  <th className="table-header">Stores</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Last Login</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => (
                  <tr
                    key={s._id}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelected(s)}
                  >
                    <td className="table-cell font-medium">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="table-cell text-gray-500">{s.email}</td>
                    <td className="table-cell">
                      <span className={`badge ${ROLE_COLORS[s.role] || 'bg-gray-100 text-gray-700'}`}>
                        {s.role?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500">
                      {s.storeAccess?.length > 0
                        ? s.storeAccess.map((st) => st.name).join(', ')
                        : <span className="text-gray-400">All stores</span>}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="table-cell text-gray-500">
                      {s.lastLogin ? formatDate(s.lastLogin) : 'Never'}
                    </td>
                  </tr>
                ))}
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

      {/* Detail drawer */}
      {selected && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setSelected(null)} />
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Staff Details</h2>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{selected.firstName} {selected.lastName}</h3>
                <p className="text-sm text-gray-500">{selected.email}</p>
              </div>

              <div className="space-y-3">
                <DetailRow icon={Mail} label="Email" value={selected.email} />
                <DetailRow icon={Phone} label="Phone" value={selected.phone || 'N/A'} />
                <DetailRow icon={Shield} label="Role" value={selected.role?.replace(/_/g, ' ')} />
                <DetailRow
                  icon={Store}
                  label="Store Access"
                  value={selected.storeAccess?.length > 0
                    ? selected.storeAccess.map((s) => s.name).join(', ')
                    : 'All stores'}
                />
              </div>

              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">Activity</h4>
                <p className="text-sm text-gray-500">
                  Last login: {selected.lastLogin ? formatDate(selected.lastLogin) : 'Never'}
                </p>
                <p className="text-sm text-gray-500">
                  Status: {selected.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={16} className="text-gray-400 mt-0.5" />
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm text-gray-900">{value}</p>
      </div>
    </div>
  );
}