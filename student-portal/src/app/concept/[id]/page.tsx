import React from 'react';
import { ConceptWorkspace } from '@/components/ConceptWorkspace';

export default async function ConceptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ topic?: string }>;
}) {
  const { id } = await params;
  const { topic } = await searchParams;

  return <ConceptWorkspace conceptId={id} customTopic={topic} />;
}
