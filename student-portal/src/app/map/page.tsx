import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ConceptMapView } from '@/components/ConceptMapView';

export const metadata: Metadata = {
  title: 'Concept Map',
  description:
    'Interactive 8-semester Math to AI dependency graph. Trace AI/ML algorithms back to their math roots or forward to ML applications.',
};

export default function MapPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[640px] rounded-xl border border-slate-200 bg-white p-6 animate-pulse" />
      }
    >
      <ConceptMapView />
    </Suspense>
  );
}
