import type { Lesson } from '@/lib/types';
import { LESSONS_A } from './lessonsA';
import { LESSONS_B } from './lessonsB';
import { LESSONS_C } from './lessonsC';

export const CURATED_LESSONS: Record<string, Lesson> = Object.fromEntries(
  [...LESSONS_A, ...LESSONS_B, ...LESSONS_C].map((l) => [l.conceptId, l])
);

export function hasCuratedLesson(id: string): boolean {
  return id in CURATED_LESSONS;
}
