import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { UiProviders } from '@/components/ui/UiProviders';
import './globals.css';

export const metadata: Metadata = {
  title: 'Math → AI | RVCE Concept Bridge',
  description:
    'Trace RVCE Sem 1–4 mathematics directly into Sem 4–8 AI & ML concepts with context checks, plain-English translators, what-if simulators, equation-to-code matches, and guided practice.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('mathtoml:theme');var dark=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-[#F5F8FF] text-[#0F172A] font-sans selection:bg-blue-100 selection:text-blue-900 dark:bg-[#0B1120] dark:text-slate-100 dark:selection:bg-blue-500/30 dark:selection:text-blue-100">
        <UiProviders>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
        </UiProviders>
      </body>
    </html>
  );
}
