import type { Metadata } from 'next';
import { AuthSplitScreen } from '@/components/AuthSplitScreen';

export const metadata: Metadata = {
  title: 'Create Account',
  description:
    'Create a Math → AI account to track your Sem 1–8 mathematics to AI & ML prerequisite progress across devices.',
};

export default function SignupPage() {
  return <AuthSplitScreen initialMode="signup" />;
}
