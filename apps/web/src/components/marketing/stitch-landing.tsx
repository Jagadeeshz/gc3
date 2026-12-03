'use client';

import { useCallback, useRef } from 'react';
import Link from 'next/link';

/**
 * Stitch landing sections (S3–S7).
 *
 * Ported from the exported Stitch design `stitch_gc_portal_design_system/code.html` and dropped in
 * below the existing hero. The hero, the closing CTA band and the footer are deliberately NOT taken
 * from that export — they stay as they are.
 *
 * Two deliberate corrections to the export:
 *
 *  1  The export rimmed every card in a five-stop rainbow (blue → indigo → fuchsia → amber → emerald),
 *     which is the one thing the brief bans. The rim is the brand spectrum instead — violet, magenta,
 *     gold, cyan — held at 45%, so the effect survives without the card turning into a rainbow.
 *  2  Its images were generated on temporary Google CDN URLs that expire. They are our own plates.
 *
 * Typography stays Open Sans, as set for the whole site: the export's Plus Jakarta / JetBrains pairing
 * is mapped onto the existing family so the page matches the pages above and below it.
 */

const POD_NAMES = ['Creative', 'Growth', 'Strategy', 'Automation', 'Interactive', 'REMAÜ'] as const;

const PODS = [
  {
    n: '01',
    name: 'Creative',
    price: '$3,000 / MO',
    line: 'Brand identity systems, art direction, and campaign visual language.',
    meta: '120 CREDITS · 1 MGR · 2 SPEC · 2 AGENTS',
    image: '/brand/pods/creative.jpg',
  },
  {
    n: '02',
    name: 'Growth',
    price: '$6,000 / MO',
    line: 'Paid acquisition creative, funnel CRO, and B2B lifecycle retention.',
    meta: '240 CREDITS · 1 MGR · 4 SPEC · 4 AGENTS',
    image: '/brand/pods/growth.jpg',
  },
  {
    n: '03',
    name: 'Strategy',
    price: '$9,000 / MO',
    line: 'Positioning, commercial models and the roadmap the work follows.',
    meta: '360 CREDITS · 1 MGR · 6 SPEC · 6 AGENTS',
    image: '/brand/pods/strategy.jpg',
  },
  {
    n: '04',
    name: 'Automation',
    price: '$25 / CR',
    line: 'Process audits, internal tooling and the workflows that remove the manual step.',
    meta: 'CUSTOM TEAM · PER-CREDIT',
    image: '/brand/pods/automation.jpg',
  },
  {
    n: '05',
    name: 'Interactive',
    price: '$25 / CR',
    line: 'Product surfaces, prototypes and front-end builds that hold in production.',
    meta: 'CUSTOM TEAM · PER-CREDIT',
    image: '/brand/pods/interactive.jpg',
  },
  {
    n: '06',
    name: 'REMAÜ',
    price: '$8,000 / MO',
    line: 'Standing capacity on tap — hours rather than credits, shared across pods.',
    meta: '240 H · 280 PEAK · 3-MONTH MIN',
    image: '/brand/pods-hall-clean.jpg',
  },
];

const STEPS = [
  {
    n: '01',
    key: 'SCOPING CONVERSATION',
    title: 'Scope your bottleneck',
    body: 'A 25-minute working call to separate standing capacity from one-off work.',
    image: '/brand/pricing-hero.jpg',
    offset: '',
  },
  {
    n: '02',
    key: 'YOUR POD & POOL',
    title: 'Lock your monthly pool',
    body: 'Select your standing pod and published credit tier with zero procurement lag.',
    image: '/brand/pods/strategy.jpg',
    offset: 'lg:mt-8',
  },
  {
    n: '03',
    key: 'MEET THE POD MANAGER',
    title: 'One name on the account',
    body: 'The manager who scoped the pod runs it, and stays accountable for the output.',
    image: '/brand/hero-statues.jpg',
    offset: '',
  },
  {
    n: '04',
    key: 'GO LIVE IN THE PORTAL',
    title: 'The queue is already live',
    body: 'Subscription, roster and request queue are in place before your first brief.',
    image: '/brand/pods-hall-clean.jpg',
    offset: 'lg:mt-8',
  },
];

const OUTCOMES = [
  {
    key: 'OUTCOME 01 · CONTINUITY',
    title: 'Named manager before the first brief',
    body: 'Your standing pod lead is assigned at kickoff. No account-manager relay and no re-briefing a new contractor every sprint.',
    image: '/brand/hero-statues.jpg',
  },
  {
    key: 'OUTCOME 02 · LIQUIDITY',
    title: 'One published credit pool across six pods',
    body: 'Shift monthly capacity fluidly between Creative, Growth, Strategy, Automation, Interactive and REMAÜ as priorities move.',
    image: '/brand/pods-hall-clean.jpg',
  },
  {
    key: 'OUTCOME 03 · ACCOUNTABILITY',
    title: 'Every request carries a clock',
    body: 'Urgent 8 hours through low 168, measured on the same terms on both sides, with the risk visible before the window closes.',
    image: '/brand/pricing-hero.jpg',
  },
];

/** Pointer spotlight, written to CSS vars — the effect the export asked for, without a JS animation loop. */
function GlowCard({
  className = '',
  children,
}: {
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  const onMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--px', `${event.clientX - rect.left}px`);
    node.style.setProperty('--py', `${event.clientY - rect.top}px`);
  }, []);

  return (
    <div ref={ref} onMouseMove={onMove} className={`st-card ${className}`}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ S3 */

export function StitchPodStrip() {
  return (
    <section
      aria-label="Capability pods"
      className="w-full border-b border-[#24272E] bg-[#11141A]/70 py-3"
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 overflow-x-auto px-6 md:px-8">
        {POD_NAMES.map((name, index) => (
          <div key={name} className="flex shrink-0 items-center gap-4">
            <span className="whitespace-nowrap font-[family-name:var(--font-sans)] text-[17px] font-semibold text-[#F4F0E8]">
              {name}
            </span>
            {index < POD_NAMES.length - 1 ? (
              <span aria-hidden="true" className="text-[15px] text-[#D9B65D]">
                +
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ S4 */

export function StitchAbout() {
  const figures = [
    { value: '6', label: 'Standing pods', note: 'Assembled around one outcome.' },
    { value: '240', label: 'Credit pool', note: 'Shift capacity across disciplines.' },
    { value: '8h', label: 'Urgent SLA', note: 'Every request carries a clock.' },
  ];

  return (
    <section
      id="about"
      className="flex w-full items-center border-b border-[#24272E] bg-[#07080B] py-20"
    >
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-6 md:px-8 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-6">
          <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9B65D]">
            Who we are
          </span>
          <h2 className="text-balance font-[family-name:var(--font-sans)] text-[30px] font-bold leading-[38px] tracking-[-0.02em] text-[#F4F0E8] lg:text-[48px] lg:leading-[54px]">
            A standing team, not an agency brief.
          </h2>
          <p className="max-w-[52ch] text-[16px] leading-[27px] text-[#9B978E]">
            Quantocos built GC³ to replace slow vendor procurement and headcount lag. Every pod combines
            one accountable human manager, dedicated specialists and internal AI workflows — operating
            inside your portal with published rates and fixed response windows.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-6">
          {figures.map((figure) => (
            <GlowCard key={figure.label} className="flex flex-col gap-2 p-6">
              <span className="st-num font-[family-name:var(--font-sans)] text-[48px] font-bold leading-none text-[#E2C777]">
                {figure.value}
              </span>
              <span className="pt-2 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F4F0E8]">
                {figure.label}
              </span>
              <span className="text-[13px] leading-[21px] text-[#9B978E]">{figure.note}</span>
            </GlowCard>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ S5 */

export function StitchPodGrid() {
  return (
    <section id="pods-grid" className="w-full border-b border-[#24272E] bg-[#07080B] py-12">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-6 md:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex flex-col gap-2">
            <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9B65D]">
              Capability grid
            </span>
            <h2 className="font-[family-name:var(--font-sans)] text-[30px] font-bold leading-[38px] tracking-[-0.02em] text-[#F4F0E8] lg:text-[48px] lg:leading-[54px]">
              Six pods. One published rate card.
            </h2>
          </div>
          <span className="st-mono text-[12px] text-[#9B978E]">
            CREATIVE · GROWTH · STRATEGY · AUTOMATION · INTERACTIVE · REMAÜ
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PODS.map((pod) => (
            <GlowCard
              key={pod.name}
              className="relative flex min-h-[340px] flex-col justify-between overflow-hidden p-7"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pod.image}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(11,13,18,0.94) 0%, rgba(11,13,18,0.80) 58%, rgba(11,13,18,0.18) 100%)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D9B65D]">
                  POD {pod.n}
                </span>
                <span className="st-mono rounded bg-[#07080B]/85 px-2 py-0.5 text-[12px] text-[#F4F0E8]">
                  {pod.price}
                </span>
              </div>

              <div className="relative z-10 flex max-w-[80%] flex-col gap-2">
                <h3 className="font-[family-name:var(--font-sans)] text-[24px] font-bold leading-[30px] text-[#F4F0E8]">
                  {pod.name}
                </h3>
                <p className="text-[14px] leading-[23px] text-[#F4F0E8]/85">{pod.line}</p>
                <span className="st-mono pt-2 text-[11px] text-[#9B978E]">{pod.meta}</span>
              </div>
            </GlowCard>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ S6 */

export function StitchJourney() {
  return (
    <section id="journey" className="relative w-full overflow-hidden border-b border-[#24272E] bg-[#11141A]/40 py-12">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-6 md:px-8">
        <div className="flex max-w-[680px] flex-col gap-2">
          <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D9B65D]">
            The journey
          </span>
          <h2 className="font-[family-name:var(--font-sans)] text-[30px] font-bold leading-[38px] tracking-[-0.02em] text-[#F4F0E8] lg:text-[48px] lg:leading-[54px]">
            Four steps between this page and a working pod.
          </h2>
        </div>

        <div className="relative">
          <svg
            aria-hidden="true"
            className="pointer-events-none -mb-12 hidden h-24 w-full lg:block"
            viewBox="0 0 1200 100"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M 60 50 C 220 50, 220 15, 390 15 C 560 15, 560 85, 760 85 C 960 85, 960 35, 1140 35"
              stroke="#D9B65D"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
          </svg>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <GlowCard
                key={step.n}
                className={`flex flex-col justify-between overflow-hidden ${step.offset}`}
              >
                <div className="relative h-36 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={step.image} alt="" className="h-full w-full object-cover opacity-75" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#11141A] to-transparent" />
                </div>
                <div className="flex flex-col gap-2 p-6">
                  <span className="st-mono text-[12px] text-[#D9B65D]">
                    {step.n} · {step.key}
                  </span>
                  <h3 className="font-[family-name:var(--font-sans)] text-[17px] font-semibold leading-[24px] text-[#F4F0E8]">
                    {step.title}
                  </h3>
                  <p className="text-[14px] leading-[23px] text-[#9B978E]">{step.body}</p>
                </div>
              </GlowCard>
            ))}
          </div>
        </div>

        <Link
          href="/how-it-works"
          className="st-mono w-fit text-[12px] uppercase tracking-[0.14em] text-[#E2C777] hover:text-[#F4F0E8]"
        >
          How a pod starts →
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ S7 */

export function StitchCommitments() {
  return (
    <section id="commitments" className="w-full border-b border-[#24272E] bg-[#07080B] py-12">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-stretch gap-6 px-6 md:grid-cols-3 md:px-8">
        {OUTCOMES.map((outcome) => (
          <GlowCard
            key={outcome.key}
            className="relative flex h-full flex-col justify-between gap-6 overflow-hidden p-8"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={outcome.image}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(11,13,18,0.94) 0%, rgba(11,13,18,0.80) 58%, rgba(11,13,18,0.22) 100%)',
              }}
            />

            <header className="relative z-10 flex max-w-[85%] flex-col gap-2">
              <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D9B65D]">
                {outcome.key}
              </span>
              <h3 className="font-[family-name:var(--font-sans)] text-[22px] font-bold leading-[29px] text-[#F4F0E8]">
                {outcome.title}
              </h3>
            </header>

            <p className="relative z-10 max-w-[85%] text-[14px] leading-[23px] text-[#F4F0E8]/85">
              {outcome.body}
            </p>
          </GlowCard>
        ))}
      </div>
    </section>
  );
}

export function StitchLandingSections() {
  return (
    <>
      <StitchPodStrip />
      <StitchAbout />
      <StitchPodGrid />
      <StitchJourney />
      <StitchCommitments />
    </>
  );
}
