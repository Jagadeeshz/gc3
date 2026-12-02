'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Check, Copy, Loader2 } from 'lucide-react';
import type { OnboardingProfileDTO } from '@gc3/types';
import { ONBOARDING_STATUS_LABEL } from '@gc3/types';
import { ApiClientError } from '@/lib/api-client';
import {
  createInvite,
  fetchOnboardingForStaff,
  savePlan,
  saveSnapshot,
  updateWelcome,
} from '@/lib/onboarding-api';
import { useSession } from '@/lib/session-context';

/**
 * One client's desk, from the staff side.
 *
 * The two documents are plain markdown on purpose: a snapshot is a judgement about someone's
 * business, and a rich editor would let formatting hide the sentence that is actually wrong. The
 * client confirms exactly the text stored here.
 */

const TEMPLATE = `## What you do

## Who you serve

## What is working

## What is not working

## What we understood about the goal

## How we will work together`;

export default function StaffDeskPage() {
  const params = useParams<{ organizationId: string }>();
  const organizationId = String(params.organizationId);
  const { session } = useSession();
  const token = session?.accessToken ?? null;

  const [profile, setProfile] = useState<OnboardingProfileDTO | null>(null);
  const [welcome, setWelcome] = useState('');
  const [snapshot, setSnapshot] = useState('');
  const [plan, setPlan] = useState('');
  const [email, setEmail] = useState('');
  const [invite, setInvite] = useState<{ link: string; expiresAt: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      const next = await fetchOnboardingForStaff(token, organizationId);
      setProfile(next);
      setWelcome(next.welcomeMessage ?? '');
      setSnapshot(next.snapshotMarkdown ?? TEMPLATE);
      setPlan(next.planMarkdown ?? '');
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : 'Could not open this desk.');
    } finally {
      setLoading(false);
    }
  }, [token, organizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(name: string, run: () => Promise<OnboardingProfileDTO>, done: string) {
    setBusy(name);
    setError(null);
    setNote(null);
    try {
      const next = await run();
      setProfile(next);
      setNote(done);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : 'That did not save.');
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-3 px-8 py-10 text-[13.5px] text-[#A7A9B0]">
        <Loader2 className="h-4 w-4 animate-spin" /> Opening the desk…
      </div>
    );
  }

  if (!profile || !token) {
    return <p className="px-8 py-10 text-[13.5px] text-[#A7A9B0]">{error ?? 'This desk is not available.'}</p>;
  }

  const answers = profile.discoveryAnswers;
  const planLocked = !profile.snapshotConfirmedAt;

  return (
    <div className="mx-auto max-w-[1080px] px-8 py-10">
      <Link href="/ops/onboarding" className="inline-flex items-center gap-2 text-[12px] text-[#A7A9B0] hover:text-[#F4F0E8]">
        <ArrowLeft className="h-3.5 w-3.5" /> Onboarding queue
      </Link>

      <header className="mt-5 mb-8 border-b border-[#24272E] pb-6">
        <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.22em] text-[#D9B65D]">
          {ONBOARDING_STATUS_LABEL[profile.status]}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-[36px] leading-tight text-[#F4F0E8]">
          {answers?.companyNameAndWebsite ?? 'Client desk'}
        </h1>
        <p className="mt-2 text-[12.5px] text-[#6b6f78]">
          {profile.pod?.name ?? 'No pod assigned'} · {profile.manager?.name ?? 'No manager assigned'}
          {profile.discoverySubmittedAt
            ? ` · form submitted ${new Date(profile.discoverySubmittedAt).toLocaleDateString()}`
            : ' · form not submitted'}
        </p>
      </header>

      {error ? (
        <div className="mb-6 rounded-lg border border-[#5b2a2a] bg-[#1a0f10] px-4 py-3 text-[13px] text-[#e2a0a0]">{error}</div>
      ) : null}
      {note ? (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-[#3d3420] bg-[#151208] px-4 py-3 text-[13px] text-[#E2C777]">
          <Check className="h-4 w-4" /> {note}
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          {/* welcome */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-[19px] text-[#F4F0E8]">Welcome note</h2>
            <textarea
              rows={4}
              value={welcome}
              onChange={(event) => setWelcome(event.target.value)}
              className="mt-4 w-full resize-y rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 text-[13px] leading-6 text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
            />
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                act(
                  'welcome',
                  () => updateWelcome(token, organizationId, { welcomeMessage: welcome }),
                  'Welcome note saved — the client sees it immediately.',
                )
              }
              className="mt-3 rounded-full border border-[#24272E] px-4 py-2 text-[12.5px] text-[#F4F0E8] hover:border-[#D9B65D] disabled:opacity-40"
            >
              {busy === 'welcome' ? 'Saving…' : 'Save note'}
            </button>
          </section>

          {/* snapshot */}
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-[19px] text-[#F4F0E8]">Business snapshot</h2>
              {profile.snapshotConfirmedAt ? (
                <span className="text-[11.5px] text-[#E2C777]">
                  Confirmed {new Date(profile.snapshotConfirmedAt).toLocaleDateString()}
                </span>
              ) : (
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.16em] text-[#6b6f78]">
                  {profile.snapshotSharedAt ? 'Shared' : 'Draft'}
                </span>
              )}
            </div>
            <textarea
              rows={16}
              value={snapshot}
              onChange={(event) => setSnapshot(event.target.value)}
              className="mt-4 w-full resize-y rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 font-[family-name:var(--font-mono)] text-[12.5px] leading-6 text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
            />
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() =>
                  act('snapshot-share', () => saveSnapshot(token, organizationId, snapshot, true), 'Snapshot shared with the client.')
                }
                className="rounded-full bg-[linear-gradient(90deg,#E2C777,#D9B65D)] px-4 py-2 text-[12.5px] font-semibold text-[#0B0D12] disabled:opacity-40"
              >
                {busy === 'snapshot-share' ? 'Sharing…' : 'Share with client'}
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => act('snapshot-save', () => saveSnapshot(token, organizationId, snapshot, false), 'Draft saved.')}
                className="rounded-full border border-[#24272E] px-4 py-2 text-[12.5px] text-[#F4F0E8] hover:border-[#D9B65D] disabled:opacity-40"
              >
                {busy === 'snapshot-save' ? 'Saving…' : 'Save draft'}
              </button>
              {profile.snapshotConfirmedAt ? (
                <span className="self-center text-[11px] text-[#6b6f78]">
                  Editing withdraws the client's confirmation.
                </span>
              ) : null}
            </div>
          </section>

          {/* plan */}
          <section className={`rounded-xl border bg-[#11141A] p-6 ${planLocked ? 'border-[#24272E] opacity-70' : 'border-[#24272E]'}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-[19px] text-[#F4F0E8]">First project plan</h2>
              {profile.planConfirmedAt ? (
                <span className="text-[11.5px] text-[#E2C777]">
                  Approved {new Date(profile.planConfirmedAt).toLocaleDateString()}
                </span>
              ) : null}
            </div>
            {planLocked ? (
              <p className="mt-3 text-[13px] leading-6 text-[#A7A9B0]">
                Locked until the client confirms the snapshot. A plan that describes a business nobody
                has agreed on is a guess in a nicer font.
              </p>
            ) : (
              <>
                <textarea
                  rows={12}
                  value={plan}
                  onChange={(event) => setPlan(event.target.value)}
                  className="mt-4 w-full resize-y rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 font-[family-name:var(--font-mono)] text-[12.5px] leading-6 text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
                />
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy !== null || plan.trim().length === 0}
                    onClick={() => act('plan-share', () => savePlan(token, organizationId, plan, true), 'Plan shared with the client.')}
                    className="rounded-full bg-[linear-gradient(90deg,#E2C777,#D9B65D)] px-4 py-2 text-[12.5px] font-semibold text-[#0B0D12] disabled:opacity-40"
                  >
                    {busy === 'plan-share' ? 'Sharing…' : 'Share with client'}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null || plan.trim().length === 0}
                    onClick={() => act('plan-save', () => savePlan(token, organizationId, plan, false), 'Draft saved.')}
                    className="rounded-full border border-[#24272E] px-4 py-2 text-[12.5px] text-[#F4F0E8] hover:border-[#D9B65D] disabled:opacity-40"
                  >
                    {busy === 'plan-save' ? 'Saving…' : 'Save draft'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-5">
            <h3 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-[#D9B65D]">
              Invite link
            </h3>
            <p className="mt-2 text-[12px] leading-6 text-[#A7A9B0]">
              Single use, seven days. Only the hash is stored, so this is the one time the link exists.
            </p>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@company.com"
              className="mt-3 w-full rounded-md border border-[#24272E] bg-[#0B0D12] px-3 py-2 text-[12.5px] text-[#F4F0E8] outline-none focus:border-[#D9B65D]"
            />
            <button
              type="button"
              disabled={busy !== null || !email.includes('@')}
              onClick={async () => {
                setBusy('invite');
                setError(null);
                try {
                  setInvite(await createInvite(token, organizationId, email));
                } catch (cause) {
                  setError(cause instanceof ApiClientError ? cause.message : 'Could not create the link.');
                } finally {
                  setBusy(null);
                }
              }}
              className="mt-3 w-full rounded-full border border-[#24272E] px-4 py-2 text-[12.5px] text-[#F4F0E8] hover:border-[#D9B65D] disabled:opacity-40"
            >
              {busy === 'invite' ? 'Creating…' : 'Create link'}
            </button>
            {invite ? (
              <div className="mt-3 rounded-md border border-[#3d3420] bg-[#151208] p-3">
                <code className="block break-all font-[family-name:var(--font-mono)] text-[11px] text-[#E2C777]">
                  {invite.link}
                </code>
                <button
                  type="button"
                  onClick={() => void navigator.clipboard?.writeText(invite.link)}
                  className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-[#D9B65D]"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
            ) : null}
          </section>

          <section className="rounded-xl border border-[#24272E] bg-[#11141A] p-5">
            <h3 className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-[#D9B65D]">
              Discovery answers
            </h3>
            {answers ? (
              <dl className="mt-3 space-y-3">
                {Object.entries(answers)
                  .filter(([, value]) => typeof value === 'string' && value.trim().length > 0)
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt className="font-[family-name:var(--font-mono)] text-[9px] uppercase tracking-[0.14em] text-[#6b6f78]">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </dt>
                      <dd className="mt-0.5 whitespace-pre-wrap text-[12px] leading-6 text-[#A7A9B0]">{String(value)}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <p className="mt-2 text-[12px] text-[#6b6f78]">Not submitted yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
