'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Crown, Sparkles } from 'lucide-react';
import { useSubscription } from '@/lib/SubscriptionContext';
import { DocumentDesignStudio } from '@/components/studio/DocumentDesignStudio';

function StudioContent() {
  const params = useSearchParams();
  const { hasFeature, loading } = useSubscription();
  const initialType = params.get('type')?.toUpperCase() === 'QUOTATION' ? 'QUOTATION' : 'CATALOGUE';

  const entitled = hasFeature('productCatalogue') || hasFeature('quotationManagement');

  if (loading) {
    return <div className="card p-12 text-center text-gray-500">Checking Enterprise entitlements…</div>;
  }

  if (!entitled) {
    return (
      <div className="card p-8 max-w-2xl mx-auto text-center space-y-4">
        <Crown className="mx-auto text-amber-500" size={40} />
        <h1 className="text-xl font-bold text-gray-900">Storler Document Design Studio (Enterprise)</h1>
        <p className="text-sm text-gray-600">
          Access 15 professional catalogue templates, 10 commercial quotation templates, business brand customisation, live multi-page preview, and AI template generation on the Enterprise plan.
        </p>
        <Link href="/subscription" className="btn-primary inline-flex">
          Upgrade to Enterprise
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles size={22} className="text-primary" />
            Storler Document Design Studio
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Design, customise, and generate AI-powered Product Catalogues & Commercial Quotations matched 1:1 to print-ready PDFs.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/documents/catalogues" className="btn-secondary text-xs">
            Catalogues
          </Link>
          <Link href="/documents/quotations" className="btn-secondary text-xs">
            Quotations
          </Link>
        </div>
      </div>

      <DocumentDesignStudio initialType={initialType} />
    </div>
  );
}

export default function DocumentDesignStudioPage() {
  return (
    <Suspense fallback={<div className="card p-12 text-center text-gray-500">Loading Design Studio…</div>}>
      <StudioContent />
    </Suspense>
  );
}
