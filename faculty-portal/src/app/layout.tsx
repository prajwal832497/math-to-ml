import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MATH to ML 🔺️ — Faculty Cross-Subject Starter Kit',
  description:
    'Align 1st-year engineering math notation with 3rd-year AI/ML terminology and inspect live anonymous lecture confusion hotspots.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('faculty:theme');var dark=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(dark){document.documentElement.classList.add('dark');}}catch(e){}})();`;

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
      <body className="min-h-dvh bg-[#F4FAF7] text-[#0F172A] font-sans selection:bg-emerald-100 selection:text-emerald-900 dark:bg-[#071410] dark:text-emerald-50">
        {children}
      </body>
    </html>
  );
}
