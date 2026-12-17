import type { Metadata } from 'next';
import { AuthSplitScreen } from '@/components/AuthSplitScreen';

export const metadata: Metadata = {
  title: 'Reset Password',
  description: 'Request a password reset link for your Math → AI account.',
};

export default function ResetPasswordPage() {
  return <AuthSplitScreen initialMode="reset" />;
}
