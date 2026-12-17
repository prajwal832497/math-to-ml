import type { Metadata } from 'next';
import { AuthSplitScreen } from '@/components/AuthSplitScreen';

export const metadata: Metadata = {
  title: 'Sign In',
  description:
    'Sign in to Math → AI to sync your semester mastery, weak prerequisite queue, and study notes, or continue locally as a guest.',
};

export default function LoginPage() {
  return <AuthSplitScreen initialMode="signin" />;
}
