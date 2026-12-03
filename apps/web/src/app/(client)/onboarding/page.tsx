'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, CircleDot, FileText, Loader2, PenLine, Sparkles, Users } from 'lucide-react';
import type { OnboardingDiscoveryAnswers, OnboardingProfileDTO, OnboardingStatus } from '@gc3/types';
import { ApiClientError } from '@/lib/api-client';
import {
  confirmPlan,
  confirmSnapshot,
  fetchOnboarding,
  markDeskViewed,
  submitDiscovery,
  type DiscoveryPayload,
} from '@/lib/onboarding-api';
import { useSession } from '@/lib/session-context';

/**
 * The Client's Digital Desk.
 *
 * Everything the client agreed to lives on one page rather than five routes: the desk is a
 * conversation with a beginning and an end, and a wizard that can be navigated backwards invites a
 * client to "un-submit" something a specialist has already read. The five steps are sections; the
 * rail shows where they are.
 */

const STEPS = [
  { n: '01', title: 'Welcome', blurb: 'Who you are working with' },
  { n: '02', title: 'Business discovery', blurb: 'Ten questions, once' },
  { n: '03', title: 'Business snapshot', blurb: 'What we understood' },
  { n: '04', title: 'First project plan', blurb: 'What happens first' },
  { n: '05', title: 'Your workspace', blurb: 'Ready to use' },
] as const;

const FIELDS: readonly { key: keyof DiscoveryPayload; label: string; hint: string; rows: number }[] = [
  { key: 'companyNameAndWebsite', label: 'Company name and website', hint: 'As you would write it on an invoice.', rows: 1 },
  { key: 'industryAndBackground', label: 'Industry and background', hint: 'What the business does and how it got here.', rows: 3 },
  { key: 'productsOrServices', label: 'Products or services', hint: 'What you sell, and to whom.', rows: 3 },
  { key: 'targetAudience', label: 'Target audience', hint: 'The buyer you are trying to reach.', rows: 2 },
  { key: 'currentChallenges', label: 'Current challenges', hint: 'The problem that made you look for a pod.', rows: 3 },
  { key: 'businessGoals', label: 'Business goals', hint: 'What success looks like in the next two quarters.', rows: 3 },
  { key: 'projectRequirements', label: 'Project requirements', hint: 'Anything that has to be true of the work itself.', rows: 3 },
  { key: 'expectedOutcomes', label: 'Expected outcomes', hint: 'What you expect to be handed at the end.', rows: 2 },
  { key: 'existingTools', label: 'Existing tools', hint: 'Optional — where the work already lives.', rows: 2 },
  { key: 'additionalInfo', label: 'Anything else', hint: 'Optional — the context that does not fit above.', rows: 2 },
];

const REQUIRED: readonly (keyof DiscoveryPayload)[] = [
  'companyNameAndWebsite',
  'industryAndBackground',
  'productsOrServices',
  'targetAudience',
  'currentChallenges',
  'businessGoals',
  'projectRequirements',
  'expectedOutcomes',
];

const STEP_OF: Record<OnboardingStatus, number> = {
  INVITED: 1,
  VIEWED: 1,
  FORM_SUBMITTED: 3,
  SNAPSHOT_SHARED: 3,
  PLAN_SHARED: 4,
  ACTIVE: 5,
};

/**
 * Markdown, rendered as text.
 *
 * The documents here are written by staff, but "written by staff" is not the same as "safe to inject":
 * this renders headings and paragraphs as elements and never as HTML, so a stray tag in a snapshot is
 * shown rather than executed. No markdown dependency, and nothing to sanitise.
 */
function Document({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => markdown.split(/\n{2,}/).filter((block) => block.trim().length > 0), [markdown]);

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const heading = /^#{1,3}\s+/.exec(block);
        if (heading) {
          return (
            <h3 key={index} className="font-[family-name:var(--font-display)] text-xl text-[#F4F0E8]">
              {block.replace(/^#{1,3}\s+/, '')}
            </h3>
          );
        }

        return (
          <p key={index} className="whitespace-pre-wrap text-[13.5px] leading-7 text-[#A7A9B0]">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function StatusChip({ status }: { status: OnboardingStatus }) {
  const tone =
    status === 'ACTIVE'
      ? { bg: 'rgba(217,182,93,0.14)', fg: '#E2C777', label: 'Active' }
      : status === 'PLAN_SHARED'
        ? { bg: 'rgba(34,211,238,0.12)', fg: '#22D3EE', label: 'Plan shared' }
        : status === 'SNAPSHOT_SHARED'
          ? { bg: 'rgba(192,38,211,0.12)', fg: '#C026D3', label: 'Snapshot shared' }
          : { bg: 'rgba(244,240,232,0.08)', fg: '#A7A9B0', label: status.replace(/_/g, ' ').toLowerCase() };

  return (
    <span
      className="rounded-full px-3 py-1 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.14em]"
      style={{ background: tone.bg, color: tone.fg }}
    >
      {tone.label}
    </span>
  );
}

export default function OnboardingDeskPage() {
  const { session } = useSession();
  const token = session?.accessToken ?? null;
  const organizationId = session?.activeOrganizationId ?? null;

  const [profile, setProfile] = useState<OnboardingProfileDTO | null>(null);
  const [draft, setDraft] = useState<DiscoveryPayload>({
    companyNameAndWebsite: '',
    industryAndBackground: '',
    productsOrServices: '',
    targetAudience: '',
    currentChallenges: '',
    businessGoals: '',
    projectRequirements: '',
    expectedOutcomes: '',
    existingTools: '',
    additionalInfo: '',
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token || !organizationId) return;
    setLoading(true);
    setError(null);

    try {
      const next = await fetchOnboarding(token, organizationId);
      setProfile(next);

      if (next.discoveryAnswers) {
        setDraft({ ...next.discoveryAnswers, existingTools: next.discoveryAnswers.existingTools ?? '', additionalInfo: next.discoveryAnswers.additionalInfo ?? '' });
      }

      if (next.status === 'INVITED') {
        setProfile(await markDeskViewed(token, organizationId));
      }
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : 'Could not load your desk.');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const currentStep = profile ? STEP_OF[profile.status] : 1;
  const submitted = Boolean(profile?.discoverySubmittedAt);
  const missing = REQUIRED.filter((key) => (draft[key] ?? '').trim().length === 0);

  async function act(name: string, run: () => Promise<OnboardingProfileDTO>) {
    setBusy(name);
    setError(null);
    try {
      setProfile(await run());
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : 'That did not save.');
    } finally {
      setBusy(null);
    }
  }

  if (!token || !organizationId) {
    return (
      <p className="p-10 text-[13.5px] text-[#A7A9B0]">Sign in to open your desk.</p>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-10 text-[13.5px] text-[#A7A9B0]">
        <Loader2 className="h-4 w-4 animate-spin" /> Opening your desk…
      </div>
    );
  }

  if (!profile) {
    return <p className="p-10 text-[13.5px] text-[#A7A9B0]">{error ?? 'Your desk is not available yet.'}</p>;
  }

  return (
    <div className="mx-auto max-w-[1180px] px-6 pb-24 pt-10">
      <header className="mb-10 border-b border-[#24272E] pb-8">
        <p className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.22em] text-[#D9B65D]">
          Client desk
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-[family-name:var(--font-display)] text-[44px] leading-[1.05] text-[#F4F0E8]">
            {currentStep === 5 ? 'Your workspace is open.' : 'Let us start with your business.'}
          </h1>
          <StatusChip status={profile.status} />
        </div>
        <p className="mt-4 max-w-[640px] text-[14px] leading-7 text-[#A7A9B0]">
          Five short steps. Everything you write here is read by the pod that will run your account, and
          everything we send back is confirmed by you before it counts.
        </p>
      </header>

      {error ? (
        <div className="mb-8 rounded-lg border border-[#5b2a2a] bg-[#1a0f10] px-4 py-3 text-[13px] text-[#e2a0a0]">
          {error}
        </div>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* rail */}
        <ol className="space-y-5 lg:border-r lg:border-[#24272E] lg:pr-6">
          {STEPS.map((step, index) => {
            const state = currentStep > index + 1 ? 'done' : currentStep === index + 1 ? 'now' : 'todo';
            return (
              <li key={step.n} className="flex gap-3">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px]"
                  style={{
                    borderColor: state === 'todo' ? '#24272E' : '#D9B65D',
                    color: state === 'todo' ? '#6b6f78' : '#D9B65D',
                    background: state === 'now' ? 'rgba(217,182,93,0.12)' : 'transparent',
                  }}
                >
                  {state === 'done' ? <Check className="h-3 w-3" /> : step.n}
                </span>
                <span>
                  <span className={`block text-[13px] ${state === 'todo' ? 'text-[#6b6f78]' : 'text-[#F4F0E8]'}`}>
                    {step.title}
                  </span>
                  <span className="block text-[11px] text-[#6b6f78]">{step.blurb}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="space-y-8">
          {/* 01 — welcome */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <SectionHead icon={<Sparkles className="h-3.5 w-3.5" />} n="01" title="Welcome" />
            <p className="mt-4 whitespace-pre-wrap text-[13.5px] leading-7 text-[#A7A9B0]">
              {profile.welcomeMessage ?? 'Your pod manager will add a welcome note here before you start.'}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Fact label="Your pod" value={profile.pod?.name ?? 'Being assigned'} icon={<Users className="h-3.5 w-3.5" />} />
              <Fact
                label="Pod manager"
                value={profile.manager ? `${profile.manager.name} · ${profile.manager.role}` : 'Being assigned'}
                icon={<CircleDot className="h-3.5 w-3.5" />}
              />
            </div>
          </section>

          {/* 02 — discovery */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <SectionHead icon={<PenLine className="h-3.5 w-3.5" />} n="02" title="Business discovery" />
            <p className="mt-3 text-[13px] leading-6 text-[#A7A9B0]">
              {submitted
                ? 'Submitted. You can update these answers — the pod sees the latest version.'
                : 'Ten questions. The more concrete the answers, the less the pod has to guess.'}
            </p>

            <div className="mt-6 space-y-5">
              {FIELDS.map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1.5 block text-[12.5px] text-[#F4F0E8]">
                    {field.label}
                    {REQUIRED.includes(field.key) ? <span className="text-[#D9B65D]"> *</span> : null}
                  </span>
                  {field.rows === 1 ? (
                    <input
                      value={draft[field.key] ?? ''}
                      onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                      className="w-full rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 text-[13px] text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
                    />
                  ) : (
                    <textarea
                      rows={field.rows}
                      value={draft[field.key] ?? ''}
                      onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                      className="w-full resize-y rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 text-[13px] leading-6 text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
                    />
                  )}
                  <span className="mt-1 block text-[11px] text-[#6b6f78]">{field.hint}</span>
                </label>
              ))}
            </div>

            <div className="mt-6 flex items-center gap-4">
              <button
                type="button"
                disabled={busy !== null || missing.length > 0}
                onClick={() => act('discovery', () => submitDiscovery(token, organizationId, draft))}
                className="rounded-full bg-[linear-gradient(90deg,#E2C777,#D9B65D)] px-5 py-2.5 text-[13px] font-semibold text-[#0B0D12] disabled:opacity-40"
              >
                {busy === 'discovery' ? 'Saving…' : submitted ? 'Update my answers' : 'Submit my answers'}
              </button>
              {missing.length > 0 ? (
                <span className="text-[11.5px] text-[#6b6f78]">
                  {missing.length} required {missing.length === 1 ? 'answer' : 'answers'} still blank
                </span>
              ) : null}
            </div>
          </section>

          {/* 03 — snapshot */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <SectionHead icon={<FileText className="h-3.5 w-3.5" />} n="03" title="Business snapshot" />
            {profile.snapshotSharedAt && profile.snapshotMarkdown ? (
              <>
                <div className="mt-4 rounded-lg border border-[#24272E] bg-[#0B0D12] p-5">
                  <Document markdown={profile.snapshotMarkdown} />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  {profile.snapshotConfirmedAt ? (
                    <span className="flex items-center gap-2 text-[12.5px] text-[#E2C777]">
                      <Check className="h-4 w-4" /> Confirmed on {new Date(profile.snapshotConfirmedAt).toLocaleDateString()}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => act('snapshot', () => confirmSnapshot(token, organizationId))}
                      className="rounded-full bg-[linear-gradient(90deg,#E2C777,#D9B65D)] px-5 py-2.5 text-[13px] font-semibold text-[#0B0D12] disabled:opacity-40"
                    >
                      {busy === 'snapshot' ? 'Confirming…' : 'This is accurate — confirm'}
                    </button>
                  )}
                  <span className="text-[11.5px] text-[#6b6f78]">
                    If we change anything, you will be asked to confirm the new text.
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-3 text-[13px] leading-6 text-[#A7A9B0]">
                Not written yet. Once your answers are in, your pod manager writes this up and shares it
                here for you to check.
              </p>
            )}
          </section>

          {/* 04 — plan */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <SectionHead icon={<ArrowRight className="h-3.5 w-3.5" />} n="04" title="First project plan" />
            {profile.planSharedAt && profile.planMarkdown ? (
              <>
                <div className="mt-4 rounded-lg border border-[#24272E] bg-[#0B0D12] p-5">
                  <Document markdown={profile.planMarkdown} />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  {profile.planConfirmedAt ? (
                    <span className="flex items-center gap-2 text-[12.5px] text-[#E2C777]">
                      <Check className="h-4 w-4" /> Confirmed on {new Date(profile.planConfirmedAt).toLocaleDateString()}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy !== null || !profile.snapshotConfirmedAt}
                      onClick={() => act('plan', () => confirmPlan(token, organizationId))}
                      className="rounded-full bg-[linear-gradient(90deg,#E2C777,#D9B65D)] px-5 py-2.5 text-[13px] font-semibold text-[#0B0D12] disabled:opacity-40"
                    >
                      {busy === 'plan' ? 'Confirming…' : 'Approve the plan'}
                    </button>
                  )}
                  {!profile.snapshotConfirmedAt ? (
                    <span className="text-[11.5px] text-[#6b6f78]">Confirm the snapshot above first.</span>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="mt-3 text-[13px] leading-6 text-[#A7A9B0]">
                Written after you confirm the snapshot — a plan for a business we have not agreed on is
                just a proposal.
              </p>
            )}
          </section>

          {/* 05 — workspace */}
          <section
            className="rounded-xl border p-6"
            style={{ borderColor: currentStep === 5 ? '#D9B65D' : '#24272E', background: '#11141A' }}
          >
            <SectionHead icon={<Check className="h-3.5 w-3.5" />} n="05" title="Your workspace" />
            <p className="mt-3 text-[13px] leading-6 text-[#A7A9B0]">
              {currentStep === 5
                ? 'Your subscription, pod and request queue are live. Raise your first request when you are ready.'
                : 'Opens when the plan is approved. Everything below is already built — it is waiting on this desk, not on a build.'}
            </p>
            <Link
              href={currentStep === 5 ? '/overview' : '/overview'}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#24272E] px-5 py-2.5 text-[13px] text-[#F4F0E8] hover:border-[#D9B65D]"
            >
              Go to your workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

function SectionHead({ icon, n, title }: { icon: React.ReactNode; n: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D9B65D]/40 text-[#D9B65D]">
        {icon}
      </span>
      <span className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.2em] text-[#D9B65D]">
        {n}
      </span>
      <h2 className="font-[family-name:var(--font-display)] text-[19px] text-[#F4F0E8]">{title}</h2>
    </div>
  );
}

function Fact({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-[#24272E] bg-[#0B0D12] px-4 py-3">
      <span className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.18em] text-[#6b6f78]">
        {icon}
        {label}
      </span>
      <span className="mt-1.5 block text-[13px] text-[#F4F0E8]">{value}</span>
    </div>
  );
}
