import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MATH to ML 🔺️ — Student Learning Portal',
  description:
    'Make AI Math visual, intuitive, and transparent with prerequisite family trees, color-matched Math-to-Code X-Rays, and live parameter visualizers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#F5F8FF] text-[#0F172A] font-sans selection:bg-blue-100 selection:text-blue-900">
        {children}
      </body>
    </html>
  );
}
