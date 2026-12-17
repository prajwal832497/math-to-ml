import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { AppShell } from '@/components/AppShell';
import { GlobalModals } from '@/components/GlobalModals';
import { Navbar } from '@/components/Navbar';
import { PortalProvider } from '@/components/PortalProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Math → AI | 8-Semester Concept Bridge',
    template: '%s | Math → AI',
  },
  description:
    'Interactive 8-semester mathematics-to-AI concept map, 3-question pre-class diagnostics, KaTeX derivations, NumPy code bridges, and live canvas visualizers.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col font-sans bg-[#F8FAFC] text-[#0F172A]">
        <PortalProvider>
          <Navbar />
          <AppShell>{children}</AppShell>
          <GlobalModals />
        </PortalProvider>
      </body>
    </html>
  );
}
