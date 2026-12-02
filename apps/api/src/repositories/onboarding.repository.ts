import { createHash, randomBytes } from 'node:crypto';
import type { OnboardingDiscoveryAnswers, OnboardingProfileDTO, OnboardingQueueRow, OnboardingStatus } from '@gc3/types';
import type { Prisma } from '../generated/prisma/client';
import { prisma } from '../db/client';
import { ApiError } from '../lib/api-error';
import { recordAudit } from '../audit/audit-log';

/**
 * The Client's Digital Desk — every query for the onboarding kit lives here.
 *
 * Two rules the status machine enforces in code rather than in comments:
 *
 *   1  Nothing advances without the client's own confirmation. A snapshot they never agreed to is
 *      our opinion in a document.
 *   2  Editing a confirmed document clears the confirmation. Otherwise a client can approve one
 *      text and have a different one shipped underneath them.
 */

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export interface OnboardingRaw {
  readonly id: string;
  readonly organizationId: string;
  readonly status: OnboardingStatus;
  readonly welcomeMessage: string | null;
  readonly clientLogoUrl: string | null;
  readonly podId: string | null;
  readonly managerUserId: string | null;
  readonly discoveryAnswers: Prisma.JsonValue | null;
  readonly discoverySubmittedAt: Date | null;
  readonly snapshotMarkdown: string | null;
  readonly snapshotSharedAt: Date | null;
  readonly snapshotConfirmedAt: Date | null;
  readonly planMarkdown: string | null;
  readonly planSharedAt: Date | null;
  readonly planConfirmedAt: Date | null;
}

async function loadProfile(organizationId: string) {
  const existing = await prisma.onboardingProfile.findUnique({ where: { organizationId } });
  if (existing) return existing;

  // An organisation that already has live work is, by definition, onboarded. Creating the row as
  // ACTIVE is what stops the portal from showing a welcome flow to a client in their second year.
  const summary = await prisma.organizationSubscription.findUnique({
    where: { organizationId },
    select: { id: true },
  });

  return prisma.onboardingProfile.create({
    data: {
      organizationId,
      status: summary ? 'ACTIVE' : 'INVITED',
    },
  });
}

function toDTO(
  profile: OnboardingRaw,
  pod: { id: string; name: string } | null,
  manager: { id: string; fullName: string; email: string } | null,
): OnboardingProfileDTO {
  return {
    organizationId: profile.organizationId,
    status: profile.status,
    welcomeMessage: profile.welcomeMessage,
    clientLogoUrl: profile.clientLogoUrl,
    pod,
    manager: manager
      ? { id: manager.id, name: manager.fullName, role: 'Pod manager', initials: initialsOf(manager.fullName) }
      : null,
    discoveryAnswers: (profile.discoveryAnswers as OnboardingDiscoveryAnswers | null) ?? null,
    discoverySubmittedAt: profile.discoverySubmittedAt?.toISOString() ?? null,
    snapshotMarkdown: profile.snapshotMarkdown,
    snapshotSharedAt: profile.snapshotSharedAt?.toISOString() ?? null,
    snapshotConfirmedAt: profile.snapshotConfirmedAt?.toISOString() ?? null,
    planMarkdown: profile.planMarkdown,
    planSharedAt: profile.planSharedAt?.toISOString() ?? null,
    planConfirmedAt: profile.planConfirmedAt?.toISOString() ?? null,
  };
}

export const onboardingRepository = {
  async find(organizationId: string): Promise<OnboardingProfileDTO> {
    const profile = await loadProfile(organizationId);

    const [pod, manager] = await Promise.all([
      profile.podId ? prisma.pod.findFirst({ where: { id: profile.podId }, select: { id: true, name: true } }) : null,
      profile.managerUserId
        ? prisma.user.findFirst({ where: { id: profile.managerUserId }, select: { id: true, fullName: true, email: true } })
        : null,
    ]);

    return toDTO(profile, pod, manager);
  },

  /** Idempotent: the second call is a no-op, not an error. */
  async markViewed(organizationId: string, actorId: string | null): Promise<void> {
    const profile = await loadProfile(organizationId);
    if (profile.status !== 'INVITED') return;

    await prisma.onboardingProfile.update({ where: { organizationId }, data: { status: 'VIEWED' } });
    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: 'onboarding.viewed',
      targetType: 'onboarding_profile',
      targetId: profile.id,
    });
  },

  async saveDiscovery(
    organizationId: string,
    answers: OnboardingDiscoveryAnswers,
    actorId: string | null,
  ): Promise<void> {
    const profile = await loadProfile(organizationId);

    await prisma.onboardingProfile.update({
      where: { organizationId },
      data: {
        discoveryAnswers: answers as unknown as Prisma.InputJsonValue,
        discoverySubmittedAt: new Date(),
        status: profile.status === 'INVITED' || profile.status === 'VIEWED' ? 'FORM_SUBMITTED' : profile.status,
      },
    });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: 'onboarding.discovery_submitted',
      targetType: 'onboarding_profile',
      targetId: profile.id,
    });
  },

  async updateWelcome(
    organizationId: string,
    data: { welcomeMessage?: string; podId?: string | null; managerUserId?: string | null; clientLogoUrl?: string | null },
    actorId: string | null,
  ): Promise<void> {
    await loadProfile(organizationId);

    // A pod is tenant-owned: assigning one from another tenant would leak its name through the
    // client's own desk. Checked here because the repository is the last place that can see it.
    if (data.podId) {
      const pod = await prisma.pod.findFirst({
        where: { id: data.podId, organizationId, deletedAt: null },
        select: { id: true },
      });
      if (!pod) {
        throw new ApiError(404, 'NOT_FOUND', 'That pod does not belong to this organisation.');
      }
    }

    if (data.managerUserId) {
      const manager = await prisma.user.findFirst({
        where: { id: data.managerUserId, platformRole: { not: null }, deletedAt: null },
        select: { id: true },
      });
      if (!manager) {
        throw new ApiError(404, 'NOT_FOUND', 'That manager is not a staff member.');
      }
    }

    await prisma.onboardingProfile.update({ where: { organizationId }, data });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: 'onboarding.welcome_updated',
      targetType: 'onboarding_profile',
    });
  },

  async saveSnapshot(organizationId: string, markdown: string, share: boolean, actorId: string | null): Promise<void> {
    const profile = await loadProfile(organizationId);

    await prisma.onboardingProfile.update({
      where: { organizationId },
      data: {
        snapshotMarkdown: markdown,
        snapshotSharedAt: share ? new Date() : null,
        // editing a confirmed document withdraws the confirmation
        snapshotConfirmedAt: null,
        status: share && ['INVITED', 'VIEWED', 'FORM_SUBMITTED'].includes(profile.status) ? 'SNAPSHOT_SHARED' : profile.status,
      },
    });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: share ? 'onboarding.snapshot_shared' : 'onboarding.snapshot_saved',
      targetType: 'onboarding_profile',
    });
  },

  async confirmSnapshot(organizationId: string, actorId: string | null): Promise<void> {
    const profile = await loadProfile(organizationId);

    await prisma.onboardingProfile.update({
      where: { organizationId },
      data: {
        snapshotConfirmedAt: new Date(),
        status: profile.planSharedAt ? 'PLAN_SHARED' : 'SNAPSHOT_SHARED',
      },
    });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: 'onboarding.snapshot_confirmed',
      targetType: 'onboarding_profile',
    });
  },

  async savePlan(organizationId: string, markdown: string, share: boolean, actorId: string | null): Promise<void> {
    const profile = await loadProfile(organizationId);

    await prisma.onboardingProfile.update({
      where: { organizationId },
      data: {
        planMarkdown: markdown,
        planSharedAt: share ? new Date() : null,
        planConfirmedAt: null,
        status: share ? 'PLAN_SHARED' : profile.status,
      },
    });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: share ? 'onboarding.plan_shared' : 'onboarding.plan_saved',
      targetType: 'onboarding_profile',
    });
  },

  async confirmPlan(organizationId: string, actorId: string | null): Promise<void> {
    const profile = await loadProfile(organizationId);

    await prisma.onboardingProfile.update({
      where: { organizationId },
      data: { planConfirmedAt: new Date(), status: 'ACTIVE' },
    });

    await recordAudit({
      organizationId,
      actorType: actorId ? 'USER' : 'SYSTEM',
      actorId,
      action: 'onboarding.activated',
      targetType: 'onboarding_profile',
      targetId: profile.id,
    });
  },

  async listForOps(status?: OnboardingStatus): Promise<OnboardingQueueRow[]> {
    const rows = await prisma.onboardingProfile.findMany({
      where: status ? { status } : undefined,
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: { organization: { select: { name: true } } },
    });

    const podIds = [...new Set(rows.map((r) => r.podId).filter((v): v is string => Boolean(v)))];
    const managerIds = [...new Set(rows.map((r) => r.managerUserId).filter((v): v is string => Boolean(v)))];

    const [pods, managers] = await Promise.all([
      podIds.length ? prisma.pod.findMany({ where: { id: { in: podIds } }, select: { id: true, name: true } }) : [],
      managerIds.length
        ? prisma.user.findMany({ where: { id: { in: managerIds } }, select: { id: true, fullName: true } })
        : [],
    ]);

    const podName = new Map(pods.map((p) => [p.id, p.name]));
    const managerName = new Map(managers.map((m) => [m.id, m.fullName]));

    return rows.map((row) => ({
      organizationId: row.organizationId,
      organization: row.organization.name,
      status: row.status,
      pod: row.podId ? podName.get(row.podId) ?? null : null,
      manager: row.managerUserId ? managerName.get(row.managerUserId) ?? null : null,
      discoverySubmittedAt: row.discoverySubmittedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    }));
  },

  /** Returns the raw link exactly once; only the hash is ever stored. */
  async createInvite(organizationId: string, email: string, ttlHours: number): Promise<{ rawToken: string; expiresAt: Date }> {
    const rawToken = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await prisma.onboardingInvite.create({
      data: { organizationId, email, tokenHash: hashToken(rawToken), expiresAt },
    });

    await recordAudit({
      organizationId,
      action: 'onboarding.invite_created',
      targetType: 'onboarding_invite',
      metadata: { email, expiresAt: expiresAt.toISOString() },
    });

    return { rawToken, expiresAt };
  },

  async findInviteByToken(rawToken: string) {
    return prisma.onboardingInvite.findUnique({ where: { tokenHash: hashToken(rawToken) } });
  },

  async markInviteUsed(id: string): Promise<void> {
    await prisma.onboardingInvite.update({ where: { id }, data: { usedAt: new Date() } });
  },
};
