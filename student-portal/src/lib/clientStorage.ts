'use client';

import type { BookRef, Lesson } from '@/lib/types';

export type ConfidenceTag = 'refresh' | 'learning' | 'solid';
export type StudyStyle = 'intuition' | 'balanced' | 'exam';

export interface StudentProfile {
  id: string; // 'guest' | 'local-...' | supabase user id
  name: string;
  email?: string;
  usn?: string;
  semester: number; // 1..8
  studyStyle: StudyStyle;
  mode: 'guest' | 'local' | 'demo' | 'supabase';
  signedInAt: number;
}

export interface ConceptNote {
  conceptId: string;
  title: string;
  isCustom?: boolean;
  confidence: ConfidenceTag;
  savedDiagnosis?: string;
  savedBreakdown?: { studentText: string; feedback: string; savedAt: number };
  updatedAt: number;
}

export interface StoredLessonEntry {
  topicTitle: string;
  lesson: Lesson;
  extraBooks: BookRef[];
  videoQuery?: string;
  savedAt: number;
}

export interface RecentTopic {
  id: string;
  title: string;
  isCustom?: boolean;
  visitedAt: number;
}

const KEY_STORAGE = 'mathtoml:groqKey';
const PROFILE_STORAGE = 'mathtoml:studentProfile';
const BANNER_DISMISSED_KEY = 'mathtoml:welcomeDismissed';
const CUSTOM_LESSON_PREFIX = 'mathtoml:lesson:';

const DEFAULT_PROFILE: StudentProfile = {
  id: 'guest',
  name: 'Guest Explorer',
  semester: 5,
  studyStyle: 'balanced',
  mode: 'guest',
  signedInAt: 0,
};

function notifyStore(eventName = 'mathtoml:profile-changed') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName));
  }
}

function scopeKey(base: string, profileId?: string): string {
  const id = profileId ?? getStudentProfile().id ?? 'guest';
  return `mathtoml:u:${id}:${base}`;
}

/* ---------------- API Key ---------------- */

export function getSavedGroqKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setSavedGroqKey(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = key.trim();
    if (clean) window.localStorage.setItem(KEY_STORAGE, clean);
    else window.localStorage.removeItem(KEY_STORAGE);
    notifyStore('mathtoml:key-changed');
  } catch {
    // ignore storage errors
  }
}

/* ---------------- Profile & Auth Session ---------------- */

export function getStudentProfile(): StudentProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<StudentProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      semester:
        typeof parsed.semester === 'number' && parsed.semester >= 1 && parsed.semester <= 8
          ? Math.round(parsed.semester)
          : 5,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveStudentProfile(patch: Partial<StudentProfile>): StudentProfile {
  const cur = getStudentProfile();
  const next: StudentProfile = {
    ...cur,
    ...patch,
    signedInAt: patch.signedInAt ?? (cur.signedInAt || Date.now()),
    semester:
      typeof patch.semester === 'number' && patch.semester >= 1 && patch.semester <= 8
        ? Math.round(patch.semester)
        : cur.semester,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROFILE_STORAGE, JSON.stringify(next));
      notifyStore();
    } catch {
      // ignore
    }
  }
  return next;
}

export function signOutStudent(): StudentProfile {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PROFILE_STORAGE);
      notifyStore();
    } catch {
      // ignore
    }
  }
  return DEFAULT_PROFILE;
}

export function isWelcomeDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissWelcomeBanner(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    notifyStore();
  } catch {
    // ignore
  }
}

/* ---------------- Cached AI Lessons ---------------- */

export function getCachedLesson(id: string): StoredLessonEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${CUSTOM_LESSON_PREFIX}${id}`);
    if (!raw) return null;
    return JSON.parse(raw) as StoredLessonEntry;
  } catch {
    return null;
  }
}

export function saveCachedLesson(id: string, entry: StoredLessonEntry): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CUSTOM_LESSON_PREFIX}${id}`, JSON.stringify(entry));
  } catch {
    // ignore
  }
}

export function listCachedCustomLessons(): { id: string; entry: StoredLessonEntry }[] {
  if (typeof window === 'undefined') return [];
  const out: { id: string; entry: StoredLessonEntry }[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(`${CUSTOM_LESSON_PREFIX}custom-`)) {
        const raw = window.localStorage.getItem(k);
        if (raw) {
          out.push({ id: k.slice(CUSTOM_LESSON_PREFIX.length), entry: JSON.parse(raw) });
        }
      }
    }
  } catch {
    // ignore
  }
  return out.sort((a, b) => b.entry.savedAt - a.entry.savedAt);
}

/* ---------------- Recent Topics ---------------- */

export function getRecentTopics(): RecentTopic[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(scopeKey('recent'));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentTopic[]) : [];
  } catch {
    return [];
  }
}

export function recordRecentTopic(id: string, title: string, isCustom = false): void {
  if (typeof window === 'undefined') return;
  try {
    const cur = getRecentTopics().filter((r) => r.id !== id);
    const next = [{ id, title, isCustom, visitedAt: Date.now() }, ...cur].slice(0, 12);
    window.localStorage.setItem(scopeKey('recent'), JSON.stringify(next));
    notifyStore('mathtoml:notebook-changed');
  } catch {
    // ignore
  }
}

/* ---------------- My Notebook (Confidence + Saved Diagnoses & Breakdowns) ---------------- */

export function getNotebook(): Record<string, ConceptNote> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(scopeKey('notebook'));
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, ConceptNote>;
  } catch {
    return {};
  }
}

export function upsertConceptNote(
  conceptId: string,
  title: string,
  patch: Partial<Omit<ConceptNote, 'conceptId' | 'title' | 'updatedAt'>>
): void {
  if (typeof window === 'undefined') return;
  try {
    const all = getNotebook();
    const prev = all[conceptId];
    all[conceptId] = {
      ...prev,
      ...patch,
      conceptId,
      title,
      confidence: patch.confidence ?? prev?.confidence ?? 'learning',
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(scopeKey('notebook'), JSON.stringify(all));
    notifyStore('mathtoml:notebook-changed');
  } catch {
    // ignore
  }
}

/* ---------------- Daily 2-Min Warm-Up Log ---------------- */

export function getDailyDoneDates(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(scopeKey('dailyDone'));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function markDailyDone(dateKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cur = new Set(getDailyDoneDates());
    cur.add(dateKey);
    window.localStorage.setItem(scopeKey('dailyDone'), JSON.stringify([...cur]));
    notifyStore('mathtoml:notebook-changed');
  } catch {
    // ignore
  }
}

export function clearNotebookData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(scopeKey('recent'));
    window.localStorage.removeItem(scopeKey('notebook'));
    window.localStorage.removeItem(scopeKey('dailyDone'));
    notifyStore('mathtoml:notebook-changed');
  } catch {
    // ignore
  }
}

/* ---------------- Cached snapshots for useSyncExternalStore ---------------- */

export const GUEST_PROFILE: StudentProfile = DEFAULT_PROFILE;
const EMPTY_RECENT_LIST: RecentTopic[] = [];
const EMPTY_NOTEBOOK_MAP: Record<string, ConceptNote> = {};
const EMPTY_STR_LIST: string[] = [];

let pRaw: string | null | undefined;
let pVal: StudentProfile = DEFAULT_PROFILE;
export function getProfileSnapshot(): StudentProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE);
    if (raw === pRaw) return pVal;
    pRaw = raw;
    pVal = getStudentProfile();
    return pVal;
  } catch {
    return DEFAULT_PROFILE;
  }
}

let rKey = '';
let rVal: RecentTopic[] = EMPTY_RECENT_LIST;
export function getRecentSnapshot(): RecentTopic[] {
  if (typeof window === 'undefined') return EMPTY_RECENT_LIST;
  try {
    const id = getStudentProfile().id;
    const raw = window.localStorage.getItem(scopeKey('recent', id)) ?? '';
    const k = `${id}:${raw}`;
    if (k === rKey) return rVal;
    rKey = k;
    rVal = getRecentTopics();
    return rVal;
  } catch {
    return EMPTY_RECENT_LIST;
  }
}

let nKey = '';
let nVal: Record<string, ConceptNote> = EMPTY_NOTEBOOK_MAP;
export function getNotebookSnapshot(): Record<string, ConceptNote> {
  if (typeof window === 'undefined') return EMPTY_NOTEBOOK_MAP;
  try {
    const id = getStudentProfile().id;
    const raw = window.localStorage.getItem(scopeKey('notebook', id)) ?? '';
    const k = `${id}:${raw}`;
    if (k === nKey) return nVal;
    nKey = k;
    nVal = getNotebook();
    return nVal;
  } catch {
    return EMPTY_NOTEBOOK_MAP;
  }
}

let dKey = '';
let dVal: string[] = EMPTY_STR_LIST;
export function getDailyDoneSnapshot(): string[] {
  if (typeof window === 'undefined') return EMPTY_STR_LIST;
  try {
    const id = getStudentProfile().id;
    const raw = window.localStorage.getItem(scopeKey('dailyDone', id)) ?? '';
    const k = `${id}:${raw}`;
    if (k === dKey) return dVal;
    dKey = k;
    dVal = getDailyDoneDates();
    return dVal;
  } catch {
    return EMPTY_STR_LIST;
  }
}

let kVal = '';
let kLoaded = false;
export function getGroqKeySnapshot(): string {
  if (typeof window === 'undefined') return '';
  try {
    const cur = getSavedGroqKey();
    if (!kLoaded || cur !== kVal) {
      kLoaded = true;
      kVal = cur;
    }
    return kVal;
  } catch {
    return '';
  }
}

export function subscribePortalStore(cb: () => void): () => void {
  window.addEventListener('mathtoml:profile-changed', cb);
  window.addEventListener('mathtoml:notebook-changed', cb);
  window.addEventListener('mathtoml:key-changed', cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener('mathtoml:profile-changed', cb);
    window.removeEventListener('mathtoml:notebook-changed', cb);
    window.removeEventListener('mathtoml:key-changed', cb);
    window.removeEventListener('storage', cb);
  };
}

export { EMPTY_RECENT_LIST, EMPTY_NOTEBOOK_MAP, EMPTY_STR_LIST };

