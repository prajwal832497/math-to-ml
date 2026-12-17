import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CONCEPT_MAP } from '@/data/concepts';
import { BridgeWorkspace } from '@/components/BridgeWorkspace';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const concept = CONCEPT_MAP[id];
  if (!concept) {
    return { title: 'Concept Not Found' };
  }
  return {
    title: `${concept.title} (${concept.course})`,
    description: `${concept.summary} Practice with a 3-question Gap Check, KaTeX equations, NumPy code, and a live canvas visualizer.`,
  };
}

export default async function ConceptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const concept = CONCEPT_MAP[id];
  if (!concept) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="h-[520px] rounded-xl border border-slate-200 bg-white p-6 animate-pulse" />
      }
    >
      <BridgeWorkspace key={concept.id} concept={concept} />
    </Suspense>
  );
}
