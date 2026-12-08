'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useBusiness } from '@/lib/BusinessContext';
import { Building2, Check, Eye } from 'lucide-react';

export default function BusinessesPage() {
  const { businesses, activeBusiness, switchBusiness } = useBusiness();
  const [switching, setSwitching] = useState<string | null>(null);

  const handleSwitch = async (businessId: string) => {
    setSwitching(businessId);
    try {
      await switchBusiness(businessId);
    } finally {
      setSwitching(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Businesses</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage and switch between your businesses
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {businesses.map((b) => {
          const isCurrent = String(b._id) === String(activeBusiness?._id);
          return (
            <div
              key={b._id}
              className={`card p-6 transition-all ${
                isCurrent ? 'ring-2 ring-primary' : 'hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="rounded-lg bg-primary-50 p-3">
                  <Building2 size={24} className="text-primary-600" />
                </div>
                {isCurrent && (
                  <span className="badge bg-primary-100 text-primary-700">
                    <Check size={12} className="mr-1" />
                    Active
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900">{b.name}</h3>
              <p className="text-sm text-gray-500 mt-1">{b.slug}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 gap-2">
                <span className="badge bg-gray-100 text-gray-700">{b.role}</span>
                <div className="flex items-center gap-2">
                  <Link href={`/businesses/${b._id}`} className="btn-ghost border border-gray-200 px-2.5 py-1 text-xs">
                    <Eye size={13} /> Details
                  </Link>
                  {!isCurrent && (
                    <button
                      onClick={() => handleSwitch(b._id)}
                      disabled={switching === b._id}
                      className="btn-secondary text-xs"
                    >
                      {switching === b._id ? 'Switching…' : 'Switch'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}