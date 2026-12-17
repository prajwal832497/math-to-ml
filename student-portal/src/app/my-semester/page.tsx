import type { Metadata } from 'next';
import { MySemesterView } from '@/components/MySemesterView';

export const metadata: Metadata = {
  title: 'My Semester',
  description:
    'Track your semester mastery progress, review weak prerequisites flagged by Gap Checks, and manage your saved Math → AI study notes.',
};

export default function MySemesterPage() {
  return <MySemesterView />;
}
