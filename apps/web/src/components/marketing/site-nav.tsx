'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X } from 'lucide-react';
import { openBookDemo } from './book-demo';
import { QuantocosMark } from '@/components/brand/quantocos-mark';

/**
 * Public site navigation — a hover-opened mega panel per section.
 *
 * The menu is the site's structure, so each panel shows a whole section at once: the six pods, the
 * four steps, the comparison. Someone deciding whether to book a call should be able to see what
 * they would be buying without leaving the page they are on.
 *
 * Everything in a panel points at a page or an anchor that exists. There are no placeholder links
 * here — a menu full of "coming soon" teaches people to stop opening it.
 */

type NavLink = { readonly label: string; readonly note?: string; readonly href: string };
type NavColumn = { readonly group: string; readonly links: readonly NavLink[] };
type NavFeature = {
  readonly eyebrow: string;
  readonly title: string;
  readonly body: string;
  readonly cta: string;
  readonly href: string;
};

interface NavMenu {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly columns: readonly NavColumn[];
  readonly feature: NavFeature;
  readonly footer?: readonly NavLink[];
}

const MENUS: readonly NavMenu[] = [
  {
    key: 'pods',
    label: 'Pods',
    href: '/pods',
    columns: [
      {
        group: 'The catalogue',
        links: [
          { label: 'Creative', href: '/pods#pod-creative', note: 'Brand systems, campaign visuals, production artwork' },
          { label: 'Growth', href: '/pods#pod-growth', note: 'Performance, lifecycle and the analytics behind them' },
          { label: 'Strategy', href: '/pods#pod-strategy', note: 'Positioning, roadmaps and commercial models' },
        ],
      },
      {
        group: 'Specialist units',
        links: [
          { label: 'Automation', href: '/pods#pod-automation', note: 'Process audits, internal tooling, workflows' },
          { label: 'Interactive', href: '/pods#pod-interactive', note: 'Product surfaces, prototypes, front-end builds' },
          { label: 'REMAÜ', href: '/pods#pod-remau', note: 'Capacity on tap — hours, not credits' },
        ],
      },
    ],
    feature: {
      eyebrow: 'How a pod is composed',
      title: 'One manager, a fixed roster, a published pool.',
      body: 'A pod is assembled around one outcome and priced before the first request. Composition and credits are decided up front, not negotiated around the work.',
      cta: 'See the catalogue',
      href: '/pods',
    },
    footer: [
      { label: 'Compare with an agency', href: '/why-a-pod#comparison' },
      { label: 'Published pricing', href: '/pricing' },
    ],
  },
  {
    key: 'solutions',
    label: 'Solutions',
    href: '/pods',
    columns: [
      {
        group: 'By outcome',
        links: [
          { label: 'Launch a brand', href: '/pods#pod-creative', note: 'A system, not a logo, handed over with the files' },
          { label: 'Ship demand', href: '/pods#pod-growth', note: 'Campaigns, lifecycle and the reporting behind them' },
          { label: 'Decide where to play', href: '/pods#pod-strategy', note: 'Positioning and roadmap before the spend' },
        ],
      },
      {
        group: 'By constraint',
        links: [
          { label: 'Remove a manual step', href: '/pods#pod-automation', note: 'Audits, internal tooling, integrations' },
          { label: 'Build the product surface', href: '/pods#pod-interactive', note: 'Front-end builds that survive production' },
          { label: 'Cover a whole team', href: '/pods#pod-remau', note: 'Standing capacity when a function is missing' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Not sure which pod',
      title: 'Thirty minutes on the outcome, not the org chart.',
      body: 'A scoping conversation sizes the pod from what has to ship. If no pod fits, we say so rather than composing one to fill the roster.',
      cta: 'Book a demo',
      href: '#contact',
    },
    footer: [
      { label: 'How it works', href: '/how-it-works' },
      { label: 'What day one looks like', href: '/why-a-pod' },
    ],
  },
  {
    key: 'how-it-works',
    label: 'How it works',
    href: '/how-it-works',
    columns: [
      {
        group: 'The first month',
        links: [
          { label: '01 · A scoping conversation', href: '/how-it-works', note: 'Thirty minutes on what has to ship' },
          { label: '02 · Your pod and your pool', href: '/how-it-works', note: 'Named roster and published credits' },
          { label: '03 · Meet the pod manager', href: '/how-it-works', note: 'One accountable name, before work starts' },
          { label: '04 · Go live in the portal', href: '/how-it-works', note: 'Queue, commitments and records from day one' },
        ],
      },
      {
        group: 'Commitments',
        links: [
          { label: 'A window on every request', href: '/#commitments', note: 'Urgent 8h · High 24h · Normal 72h · Low 168h' },
          { label: 'When demand doubles', href: '/why-a-pod#comparison', note: 'A second pod, without renegotiating the first' },
          { label: 'Records for finance', href: '/#commitments', note: 'Per-tenant invoices and an auditable trail' },
        ],
      },
    ],
    feature: {
      eyebrow: 'The portal',
      title: 'The work is in a system from the first morning.',
      body: 'Requests, deliverables, approvals and invoices live in one place per tenant — not in a thread somebody has to reconstruct at quarter end.',
      cta: 'Sign in to the portal',
      href: '/login',
    },
    footer: [
      { label: 'Why a pod', href: '/why-a-pod' },
      { label: 'Published pricing', href: '/pricing' },
    ],
  },
  {
    key: 'why-a-pod',
    label: 'Why a pod',
    href: '/why-a-pod',
    columns: [
      {
        group: 'The comparison',
        links: [
          { label: 'In-house, agency, pod', href: '/why-a-pod#comparison', note: 'Five dimensions, written honestly' },
          { label: 'What day one looks like', href: '/why-a-pod', note: 'Four things in place before the first request' },
        ],
      },
      {
        group: 'What holds it together',
        links: [
          { label: 'One manager, one roster', href: '/why-a-pod', note: 'Continuity that does not rotate with an account team' },
          { label: 'Commercial records', href: '/#commitments', note: 'Per-tenant, dated, attributable to the person who acted' },
        ],
      },
    ],
    feature: {
      eyebrow: 'Published pricing',
      title: 'The price is on the page.',
      body: 'Six pods, each with a credit pool and a composition. Nothing there needs a call to unlock — the call is for deciding which one fits.',
      cta: 'See pricing',
      href: '/pricing',
    },
    footer: [
      { label: 'The catalogue', href: '/pods' },
      { label: 'How it works', href: '/how-it-works' },
    ],
  },
];

const PLAIN_LINKS: readonly NavLink[] = [{ label: 'Pricing', href: '/pricing' }];

export function SiteNav() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSection, setMobileSection] = useState<string | null>(null);
  const [lifted, setLifted] = useState(false);

  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);

  const clearTimers = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (openTimer.current) clearTimeout(openTimer.current);
    closeTimer.current = null;
    openTimer.current = null;
  }, []);

  /** Intent, not position: opening after a short dwell stops the menu flashing as the pointer
   *  crosses the bar on its way to something else. */
  const scheduleOpen = useCallback(
    (key: string) => {
      clearTimers();
      openTimer.current = setTimeout(() => setOpenMenu(key), 110);
    },
    [clearTimers],
  );

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimer.current = setTimeout(() => setOpenMenu(null), 170);
  }, [clearTimers]);

  const closeAll = useCallback(() => {
    clearTimers();
    setOpenMenu(null);
    setMobileOpen(false);
    setMobileSection(null);
  }, [clearTimers]);

  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A route change means the menu did its job.
  useEffect(() => {
    closeAll();
  }, [pathname, closeAll]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAll();
    };

    const onClick = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) setOpenMenu(null);
    };

    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [closeAll]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const active = MENUS.find((menu) => menu.key === openMenu) ?? null;

  return (
    <>
      {/* Utility strip — mono metadata only, never a paragraph. */}
      <div className="hidden border-b border-hairline/70 bg-obsidian sm:block">
        <div className="shell flex h-9 items-center justify-between gap-4">
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-ghost-muted">
            Capability pods, governed delivery
          </p>
          <p className="hidden shrink-0 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-ghost-muted sm:flex">
            <span className="size-1.5 rounded-full bg-[var(--color-gold-light)]" aria-hidden="true" />
            Portal live · governed delivery
          </p>
        </div>
      </div>

      <header
        ref={navRef}
        onMouseLeave={scheduleClose}
        className={[
          'sticky top-0 z-50 border-b bg-obsidian/92 backdrop-blur-xl transition-colors duration-300',
          lifted || openMenu ? 'border-hairline shadow-[0_18px_40px_-32px_rgba(0,0,0,0.9)]' : 'border-transparent',
        ].join(' ')}
      >
        <div className="shell flex h-[72px] items-center justify-between gap-3 sm:gap-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Quantocos GC³ home">
            <span className="sm:hidden">
              <QuantocosMark size="md" />
            </span>
            <span className="hidden sm:block">
              <QuantocosMark size="lg" />
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {MENUS.map((menu) => {
              const open = openMenu === menu.key;
              return (
                <div key={menu.key} className="relative" onMouseEnter={() => scheduleOpen(menu.key)}>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls="mega-panel"
                    onClick={() => (open ? closeAll() : setOpenMenu(menu.key))}
                    onFocus={() => scheduleOpen(menu.key)}
                    className={[
                      'group flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] transition-colors duration-200',
                      open ? 'text-ghost' : 'text-ghost-muted hover:text-ghost',
                    ].join(' ')}
                  >
                    {menu.label}
                    <ChevronDown
                      size={13}
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${open ? 'rotate-180 text-[var(--color-gold-light)]' : ''}`}
                    />
                  </button>
                </div>
              );
            })}

            {PLAIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onMouseEnter={scheduleClose}
                className="rounded-full px-3.5 py-2 text-[13.5px] text-ghost-muted transition-colors duration-200 hover:text-ghost"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => openBookDemo()}
                className="rounded-full px-4 py-2 text-[12.5px] font-semibold btn-gold"
              >
                Book a demo
              </button>
              <Link
                href="/login"
                className="rounded-full border border-ghost/30 px-4 py-2 text-[12.5px] font-medium text-ghost transition-colors hover:border-ghost/60"
              >
                Sign in
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="grid size-11 place-items-center rounded-[10px] border border-hairline text-ghost transition-colors duration-200 hover:border-gold/40 lg:hidden"
            >
              {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* The panel lives inside the header so it inherits the sticky context and the shadow. */}
        <div id="mega-panel" className={`meganav ${active ? 'meganav--open' : ''}`}>
          <div className="meganav__inner">
            <span aria-hidden="true" className="meganav__rule" />
            {active ? (
              <div className="meganav__grid">
                <div className="meganav__cols">
                  {active.columns.map((column) => (
                    <div key={column.group} className="meganav__col">
                      <p className="meganav__group">{column.group}</p>
                      <ul className="meganav__list">
                        {column.links.map((link) => (
                          <li key={`${column.group}-${link.label}`}>
                            <Link href={link.href} onClick={closeAll} className="meganav__item">
                              <span className="meganav__label">{link.label}</span>
                              {link.note ? <span className="meganav__note">{link.note}</span> : null}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <aside className="meganav__feature">
                  <p className="meganav__eyebrow">{active.feature.eyebrow}</p>
                  <p className="meganav__title">{active.feature.title}</p>
                  <p className="meganav__body">{active.feature.body}</p>
                  {active.feature.href === '#contact' ? (
                    <button
                      type="button"
                      onClick={() => {
                        closeAll();
                        openBookDemo();
                      }}
                      className="meganav__cta"
                    >
                      {active.feature.cta}
                      <span aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <Link href={active.feature.href} onClick={closeAll} className="meganav__cta">
                      {active.feature.cta}
                      <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </aside>
              </div>
            ) : null}

            {active?.footer ? (
              <div className="meganav__foot">
                <p className="meganav__footlabel">Also in {active.label}</p>
                <div className="flex flex-wrap items-center gap-5">
                  {active.footer.map((link) => (
                    <Link key={link.href} href={link.href} onClick={closeAll} className="meganav__footlink">
                      {link.label}
                    </Link>
                  ))}
                </div>
                <Link href={active.href} onClick={closeAll} className="meganav__footall">
                  All of {active.label} <span aria-hidden="true">→</span>
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        <div className="site-spectrum" aria-hidden="true" />
      </header>

      {mobileOpen ? (
        <div
          id="mobile-nav"
          className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto border-t border-hairline bg-obsidian/98 backdrop-blur-xl lg:hidden"
        >
          <nav aria-label="Mobile" className="shell flex flex-col py-4">
            {MENUS.map((menu) => {
              const open = mobileSection === menu.key;
              return (
                <div key={menu.key} className="border-b border-hairline/60">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setMobileSection(open ? null : menu.key)}
                    className="flex w-full items-center justify-between py-4 text-left text-[15px] text-ghost"
                  >
                    {menu.label}
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${open ? 'rotate-180 text-[var(--color-gold-light)]' : 'text-ghost-muted'}`}
                    />
                  </button>

                  {open ? (
                    <div className="pb-4">
                      {menu.columns.map((column) => (
                        <div key={column.group} className="mb-4">
                          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-ghost-muted">
                            {column.group}
                          </p>
                          {column.links.map((link) => (
                            <Link
                              key={`${column.group}-${link.label}`}
                              href={link.href}
                              onClick={closeAll}
                              className="block border-l border-hairline/70 py-2 pl-3 text-[13.5px] text-ghost-muted transition-colors hover:text-ghost"
                            >
                              {link.label}
                              {link.note ? (
                                <span className="mt-0.5 block text-[11.5px] text-ghost-muted/70">{link.note}</span>
                              ) : null}
                            </Link>
                          ))}
                        </div>
                      ))}
                      <Link
                        href={menu.href}
                        onClick={closeAll}
                        className="text-[12.5px] font-semibold text-[var(--color-gold-light)]"
                      >
                        All of {menu.label} →
                      </Link>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {PLAIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeAll}
                className="flex items-center justify-between border-b border-hairline/60 py-4 text-[15px] text-ghost"
              >
                {link.label}
                <span aria-hidden="true" className="font-mono text-[10px] text-ghost-muted">
                  →
                </span>
              </Link>
            ))}

            <button
              type="button"
              onClick={() => {
                closeAll();
                openBookDemo();
              }}
              className="mt-4 rounded-full px-4 py-2.5 text-center text-[13px] font-semibold btn-gold"
            >
              Book a demo
            </button>
            <Link
              href="/login"
              onClick={closeAll}
              className="mb-6 mt-2 rounded-full border border-ghost/30 px-4 py-2.5 text-center text-[13px] font-medium text-ghost"
            >
              Sign in
            </Link>
          </nav>
        </div>
      ) : null}
    </>
  );
}
