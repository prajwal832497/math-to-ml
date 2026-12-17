import React from 'react';
import { ConceptWorkspace } from '@/components/ConceptWorkspace';

export default async function ConceptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ topic?: string; returnTo?: string }>;
}) {
  const { id } = await params;
  const { topic, returnTo } = await searchParams;

  return <ConceptWorkspace key={id} conceptId={id} customTopic={topic} returnTo={returnTo} />;
}
