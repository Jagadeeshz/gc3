'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Loader2 } from 'lucide-react';
import type { OnboardingQueueRow, OnboardingStatus } from '@gc3/types';
import { ONBOARDING_STATUS_LABEL } from '@gc3/types';
import { ApiClientError } from '@/lib/api-client';
import { listOnboardingQueue } from '@/lib/onboarding-api';
import { useSession } from '@/lib/session-context';

/**
 * The onboarding queue.
 *
 * One row per tenant, sorted by the last thing that happened rather than by when they were invited,
 * because the desk is a shared inbox: the record that moved five minutes ago is the one that needs a
 * person.
 */

const FILTERS: readonly { value: OnboardingStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'INVITED', label: 'Invited' },
  { value: 'VIEWED', label: 'Viewed' },
  { value: 'FORM_SUBMITTED', label: 'Needs a snapshot' },
  { value: 'SNAPSHOT_SHARED', label: 'With the client' },
  { value: 'PLAN_SHARED', label: 'Needs approval' },
  { value: 'ACTIVE', label: 'Active' },
];

export default function OnboardingQueuePage() {
  const { session } = useSession();
  const token = session?.accessToken ?? null;

  const [filter, setFilter] = useState<OnboardingStatus | 'ALL'>('ALL');
  const [rows, setRows] = useState<readonly OnboardingQueueRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      setRows(await listOnboardingQueue(token, filter === 'ALL' ? undefined : filter));
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : 'Could not load the queue.');
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="px-8 py-10">
      <header className="mb-8">
        <p className="font-[family-name:var(--font-mono)] text-[10.5px] uppercase tracking-[0.22em] text-[#D9B65D]">
          Client desk
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-[40px] leading-[1.05] text-[#F4F0E8]">
          Onboarding
        </h1>
        <p className="mt-3 max-w-[620px] text-[13.5px] leading-7 text-[#A7A9B0]">
          Every tenant's desk. A client reaches the workspace only when they have confirmed both the
          snapshot and the plan.
        </p>
      </header>

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={`rounded-full border px-4 py-1.5 text-[12px] transition-colors ${
                active
                  ? 'border-[#D9B65D] bg-[rgba(217,182,93,0.12)] text-[#E2C777]'
                  : 'border-[#24272E] text-[#A7A9B0] hover:border-[#3a3f4a]'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="mb-6 rounded-lg border border-[#5b2a2a] bg-[#1a0f10] px-4 py-3 text-[13px] text-[#e2a0a0]">{error}</div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-[#24272E]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#0B0D12] font-[family-name:var(--font-mono)] text-[9.5px] uppercase tracking-[0.16em] text-[#6b6f78]">
              <th className="px-5 py-3 font-normal">Organisation</th>
              <th className="px-5 py-3 font-normal">Status</th>
              <th className="px-5 py-3 font-normal">Pod</th>
              <th className="px-5 py-3 font-normal">Manager</th>
              <th className="px-5 py-3 font-normal">Form</th>
              <th className="px-5 py-3 font-normal">Updated</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-[13px] text-[#A7A9B0]">
                  <Loader2 className="mx-auto h-4 w-4 animate-spin" />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-[13px] text-[#A7A9B0]">
                  Nothing in this state.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.organizationId} className="border-t border-[#24272E] bg-[#11141A] text-[13px] text-[#F4F0E8]">
                  <td className="px-5 py-3.5">{row.organization}</td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-[rgba(217,182,93,0.12)] px-3 py-1 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-[#E2C777]">
                      {ONBOARDING_STATUS_LABEL[row.status]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-[#A7A9B0]">{row.pod ?? '—'}</td>
                  <td className="px-5 py-3.5 text-[#A7A9B0]">{row.manager ?? '—'}</td>
                  <td className="px-5 py-3.5 tabular-nums text-[#A7A9B0]">
                    {row.discoverySubmittedAt ? new Date(row.discoverySubmittedAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="px-5 py-3.5 tabular-nums text-[#A7A9B0]">
                    {new Date(row.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/ops/onboarding/${row.organizationId}`}
                      className="inline-flex items-center gap-1 text-[12px] text-[#D9B65D] hover:underline"
                    >
                      Open <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
