import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Math → AI | RVCE Concept Bridge',
  description:
    'Trace RVCE Sem 1–4 mathematics directly into Sem 4–8 AI & ML concepts with context checks, plain-English translators, what-if simulators, equation-to-code matches, and guided practice.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F5F8FF] text-[#0F172A] font-sans selection:bg-blue-100 selection:text-blue-900">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
      </body>
    </html>
  );
}
