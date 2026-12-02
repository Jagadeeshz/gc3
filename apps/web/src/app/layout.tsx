import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans, Source_Serif_4 } from 'next/font/google';
import { SessionProvider } from '@/lib/session-context';
import './globals.css';
import { GridBackground } from '@/components/site/grid-background';

/**
 * Type stack — BINDU v4 brand stack, verbatim.
 *
 * Display: Cormorant Garamond 700. Body: DM Sans (300 light / 400 / 500 label /
 * 600 strong). Mono: DM Mono 400/500. Weight is the only variable in this
 * system, so the families do not get substituted.
 */



const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-source-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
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
    <html lang="en" className={`${sourceSerif.variable} ${jakarta.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh bg-void font-sans text-warm antialiased">
        {/* One fixed layer for the whole site: the architectural grid the surfaces sit on. */}
        <GridBackground />
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
