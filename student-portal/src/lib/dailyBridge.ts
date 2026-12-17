import { CURATED_LESSONS } from '@/data/lessons';
import { CONCEPT_BY_ID } from '@/data/syllabus';
import { directUses } from '@/lib/graph';
import type { Concept, QuickCheckQ } from '@/lib/types';

export interface DailySpark {
  dateKey: string;
  concept: Concept;
  question: QuickCheckQ;
  bridgeLine: string;
}

export function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Picks 1 non-punitive math-to-AI question for today, favouring concepts close to
 * the student's current semester (or earlier foundations feeding into it).
 */
export function getDailySpark(semester: number, offset = 0): DailySpark {
  const candidates = Object.values(CURATED_LESSONS)
    .map((l) => ({ lesson: l, concept: CONCEPT_BY_ID[l.conceptId] }))
    .filter((x) => Boolean(x.concept));

  // Prefer concepts in or just before the student's current semester
  const scoped = candidates.filter((x) => x.concept.semester <= Math.max(2, semester));
  const pool = scoped.length ? scoped : candidates;

  const daySeed = Math.floor(Date.now() / 86_400_000) + offset;
  const pick = pool[Math.abs(daySeed) % pool.length];
  const qIdx = Math.abs(daySeed + semester) % pick.lesson.quickCheck.length;
  const uses = directUses(pick.concept.id);

  const bridgeLine = uses.length
    ? `Feeds directly into ${uses.slice(0, 3).map((u) => u.title).join(', ')}.`
    : pick.lesson.hook;

  return {
    dateKey: todayKey(),
    concept: pick.concept,
    question: pick.lesson.quickCheck[qIdx],
    bridgeLine,
  };
}
