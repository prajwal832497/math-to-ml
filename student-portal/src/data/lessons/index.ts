import { deriveGroundingRefs } from '@/lib/lessonFallback';
import { CURRENT_LESSON_SCHEMA_VERSION, type Lesson } from '@/lib/types';
import { CURATED_CORE_CONCEPTS } from '../coreConcepts';
import { CONCEPT_BY_ID } from '../syllabus';
import { LESSONS_A } from './lessonsA';
import { LESSONS_B } from './lessonsB';
import { LESSONS_C } from './lessonsC';

function hydrateCuratedLesson(raw: Lesson): Lesson {
  const concept = CONCEPT_BY_ID[raw.conceptId];
  const grounding = concept ? deriveGroundingRefs(concept) : undefined;
  return {
    ...raw,
    schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
    groundingTier: raw.groundingTier ?? grounding?.groundingTier,
    mathSubstrateRefs: raw.mathSubstrateRefs ?? grounding?.mathSubstrateRefs,
    domainSourceRefs: raw.domainSourceRefs ?? grounding?.domainSourceRefs,
    coreConcepts: raw.coreConcepts ?? CURATED_CORE_CONCEPTS[raw.conceptId],
  };
}

export const CURATED_LESSONS: Record<string, Lesson> = Object.fromEntries(
  [...LESSONS_A, ...LESSONS_B, ...LESSONS_C].map((l) => [l.conceptId, hydrateCuratedLesson(l)])
);

export function hasCuratedLesson(id: string): boolean {
  return id in CURATED_LESSONS;
}
