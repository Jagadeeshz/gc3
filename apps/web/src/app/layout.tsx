import type { Metadata, Viewport } from 'next';
import { Open_Sans } from 'next/font/google';
import { SessionProvider } from '@/lib/session-context';
import './globals.css';
import { GridBackground } from '@/components/site/grid-background';

/**
 * Type stack — one family, three weights.
 *
 * 400 body · 600 subheadings, buttons and labels · 700 headlines.
 *
 * Hierarchy is size and weight, not a second typeface: Open Sans 700 at 40px
 * against Open Sans 400 at 16px reads as two levels without the page feeling
 * like it was assembled from two systems. The three CSS variables below all
 * resolve to this one family, so `font-display`, `font-sans` and `font-mono`
 * stay valid class names across the site and portal — they simply no longer
 * change the typeface, only its weight and spacing.
 */



const openSans = Open_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal'],
  variable: '--font-open-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GC3 Portal — Foundation',
  description:
    'GC³ Portal: the operating platform for Global Cloud Capability & Consulting — client portal, delivery operations, pods and AI-augmented workflows.',
  applicationName: 'GC3 Portal',
};

export const viewport: Viewport = {
  themeColor: '#07080B',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { readonly children: React.ReactNode }) {
  return (
    <html lang="en" className={openSans.variable}>
      <body className="min-h-dvh bg-void font-sans text-warm antialiased">
        {/* One fixed layer for the whole site: the architectural grid the surfaces sit on. */}
        <GridBackground />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
