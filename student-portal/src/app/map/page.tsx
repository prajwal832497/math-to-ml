import React from 'react';
import { FamilyTreeCanvas } from '@/components/FamilyTreeCanvas';

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  const { focus } = await searchParams;

  return (
    <div className="space-y-4 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          8-Semester Math → AI Family Tree
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Click any math topic to see every AI algorithm that depends on it — or click an AI topic to trace back to the Sem 1–4 math roots you need first.
        </p>
      </div>

      <FamilyTreeCanvas initialFocusId={focus} />
    </div>
  );
}
