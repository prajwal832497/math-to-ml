import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In & Semester Setup',
  description:
    'Set your RVCE B.E. AI & ML semester and preferred study style locally or sign in with your account to sync notes across devices.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
