import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_CODE } from '@/data/syllabus';
import type { Concept } from '@/lib/types';

/** Concepts that list `id` as a prerequisite (direct "uses"). */
const CHILDREN: Record<string, string[]> = {};
for (const concept of CONCEPTS) {
  for (const p of concept.prereqs) {
    (CHILDREN[p] ??= []).push(concept.id);
  }
}

export function directPrereqs(id: string): Concept[] {
  return (CONCEPT_BY_ID[id]?.prereqs ?? []).map((p) => CONCEPT_BY_ID[p]).filter(Boolean);
}

export function directUses(id: string): Concept[] {
  return (CHILDREN[id] ?? []).map((p) => CONCEPT_BY_ID[p]).filter(Boolean);
}

/** All transitive prerequisites with their distance (1 = direct). */
export function ancestors(id: string): Map<string, number> {
  const out = new Map<string, number>();
  const queue: [string, number][] = (CONCEPT_BY_ID[id]?.prereqs ?? []).map((p) => [p, 1]);
  while (queue.length) {
    const [cur, d] = queue.shift()!;
    if (out.has(cur)) continue;
    out.set(cur, d);
    for (const p of CONCEPT_BY_ID[cur]?.prereqs ?? []) queue.push([p, d + 1]);
  }
  return out;
}

/** All transitive dependants (everything that breaks without `id`). */
export function descendants(id: string): Map<string, number> {
  const out = new Map<string, number>();
  const queue: [string, number][] = (CHILDREN[id] ?? []).map((p) => [p, 1]);
  while (queue.length) {
    const [cur, d] = queue.shift()!;
    if (out.has(cur)) continue;
    out.set(cur, d);
    for (const p of CHILDREN[cur] ?? []) queue.push([p, d + 1]);
  }
  return out;
}

/** Root foundations: ancestors that have no prerequisites themselves. */
export function roots(id: string): Concept[] {
  return [...ancestors(id).keys()]
    .map((k) => CONCEPT_BY_ID[k])
    .filter((c) => c && c.prereqs.length === 0);
}

/* ------------------------------ search ------------------------------ */

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export interface SearchHit {
  concept: Concept;
  score: number;
  reason: string;
}

/**
 * Indexed search across titles, aliases, plain-English lines, course codes and course names,
 * so a student can type "AI253IA", "backprop", "cosine" or "the bell curve".
 */
export function searchConcepts(query: string, limit = 12): SearchHit[] {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(' ').filter((w) => w.length > 1 || /\d/.test(w));
  const hits: SearchHit[] = [];

  for (const concept of CONCEPTS) {
    const title = norm(concept.title);
    const aliases = (concept.aliases ?? []).map(norm);
    const course = COURSE_BY_CODE[concept.course];
    const courseText = norm(`${concept.course} ${course?.name ?? ''}`);
    const plain = norm(concept.plain);
    let score = 0;
    let reason = '';

    if (title === q || aliases.includes(q)) {
      score += 100;
      reason = 'exact match';
    } else if (title.startsWith(q) || aliases.some((a) => a.startsWith(q))) {
      score += 60;
      reason = 'name match';
    } else if (title.includes(q) || aliases.some((a) => a.includes(q))) {
      score += 40;
      reason = 'name match';
    }
    if (norm(concept.course) === q || courseText.includes(q)) {
      score += 35;
      reason ||= `part of ${concept.course}`;
    }
    for (const w of words) {
      if (title.includes(w)) score += 8;
      if (aliases.some((a) => a.includes(w))) score += 6;
      if (courseText.includes(w)) score += 3;
      if (plain.includes(w)) score += 2;
    }
    if (score > 0) hits.push({ concept, score, reason: reason || 'related' });
  }
  return hits.sort((a, b) => b.score - a.score || a.concept.semester - b.concept.semester).slice(0, limit);
}

/** Topics to revise before a class on `id`: prerequisites ordered nearest-first, then by semester. */
export function revisionList(id: string, max = 6): Concept[] {
  return [...ancestors(id).entries()]
    .sort((a, b) => a[1] - b[1] || CONCEPT_BY_ID[b[0]].semester - CONCEPT_BY_ID[a[0]].semester)
    .slice(0, max)
    .map(([k]) => CONCEPT_BY_ID[k]);
}
