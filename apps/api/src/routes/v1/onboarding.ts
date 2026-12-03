import { Router } from 'express';
import { z } from 'zod';
import { AcceptInviteSchema, DiscoveryAnswersSchema, UpdatePlanSchema, UpdateSnapshotSchema, UpdateWelcomeSchema } from '@gc3/validation';
import type { OnboardingStatus } from '@gc3/types';
import { ApiError } from '../../lib/api-error';
import { requireAuth, requirePermission } from '../../middleware/auth';
import { requireTenantScope } from '../../middleware/tenant-scope';
import { onboardingRepository } from '../../repositories/onboarding.repository';

/**
 * The Client's Digital Desk.
 *
 * Mounted on the v1 router as /onboarding (so the public path is /api/v1/onboarding/accept).
 *
 * Authorisation is applied per route rather than on the router: the accept endpoint has to be
 * reachable by someone who is not signed in yet, and a router-level guard would either lock it out
 * or leave the client routes unguarded.
 */

const STATUSES = ['INVITED', 'VIEWED', 'FORM_SUBMITTED', 'SNAPSHOT_SHARED', 'PLAN_SHARED', 'ACTIVE'] as const;

function scopeOf(organizationId: string | undefined): string {
  if (!organizationId) {
    throw new ApiError(400, 'TENANT_SCOPE_REQUIRED', 'The x-organization-id header is required.');
  }
  return organizationId;
}

export const onboardingRouter: Router = Router();

/* ------------------------------------------------------------------ client */

onboardingRouter.get('/me', requireAuth, requireTenantScope, async (request, response) => {
  response.json({ data: await onboardingRepository.find(scopeOf(request.organizationId)) });
});

onboardingRouter.post('/me/viewed', requireAuth, requireTenantScope, async (request, response) => {
  await onboardingRepository.markViewed(scopeOf(request.organizationId), request.actor?.userId ?? null);
  response.json({ data: await onboardingRepository.find(scopeOf(request.organizationId)) });
});

onboardingRouter.post('/me/discovery', requireAuth, requireTenantScope, async (request, response) => {
  const answers = DiscoveryAnswersSchema.parse(request.body);
  await onboardingRepository.saveDiscovery(scopeOf(request.organizationId), answers, request.actor?.userId ?? null);
  response.status(201).json({ data: await onboardingRepository.find(scopeOf(request.organizationId)) });
});

onboardingRouter.post('/me/snapshot/confirm', requireAuth, requireTenantScope, async (request, response) => {
  const profile = await onboardingRepository.find(scopeOf(request.organizationId));
  if (!profile.snapshotSharedAt) {
    throw new ApiError(409, 'CONFLICT', 'There is no shared snapshot to confirm yet.');
  }
  await onboardingRepository.confirmSnapshot(scopeOf(request.organizationId), request.actor?.userId ?? null);
  response.json({ data: await onboardingRepository.find(scopeOf(request.organizationId)) });
});

onboardingRouter.post('/me/plan/confirm', requireAuth, requireTenantScope, async (request, response) => {
  const profile = await onboardingRepository.find(scopeOf(request.organizationId));
  if (!profile.planSharedAt) {
    throw new ApiError(409, 'CONFLICT', 'There is no shared plan to confirm yet.');
  }
  if (!profile.snapshotConfirmedAt) {
    throw new ApiError(409, 'CONFLICT', 'Confirm the business snapshot before confirming the plan.');
  }
  await onboardingRepository.confirmPlan(scopeOf(request.organizationId), request.actor?.userId ?? null);
  response.json({ data: await onboardingRepository.find(scopeOf(request.organizationId)) });
});

/* ------------------------------------------------------------------- staff */

// Staff reach the desk across tenants and take the target organisation from the path, so these
// routes deliberately skip tenant scope: the header would be the wrong organisation by definition.
const staff = [requireAuth, requirePermission('onboarding:manage')] as const;

onboardingRouter.get('/ops', ...staff, async (request, response) => {
  const parsed = z.object({ status: z.enum(STATUSES).optional() }).safeParse(request.query);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Unknown status filter.');
  response.json({ data: await onboardingRepository.listForOps(parsed.data.status as OnboardingStatus | undefined) });
});

onboardingRouter.get('/ops/:organizationId', ...staff, async (request, response) => {
  response.json({ data: await onboardingRepository.find(String(request.params.organizationId)) });
});

onboardingRouter.patch('/ops/:organizationId/welcome', ...staff, async (request, response) => {
  const body = UpdateWelcomeSchema.parse(request.body);
  await onboardingRepository.updateWelcome(String(request.params.organizationId), body, request.actor?.userId ?? null);
  response.json({ data: await onboardingRepository.find(String(request.params.organizationId)) });
});

onboardingRouter.patch('/ops/:organizationId/snapshot', ...staff, async (request, response) => {
  const body = UpdateSnapshotSchema.parse(request.body);
  await onboardingRepository.saveSnapshot(
    String(request.params.organizationId),
    body.snapshotMarkdown,
    body.share,
    request.actor?.userId ?? null,
  );
  response.json({ data: await onboardingRepository.find(String(request.params.organizationId)) });
});

onboardingRouter.patch('/ops/:organizationId/plan', ...staff, async (request, response) => {
  const body = UpdatePlanSchema.parse(request.body);

  // A plan that describes a business we have not yet agreed with the client is fiction. The
  // status machine allows it; the API does not.
  const profile = await onboardingRepository.find(String(request.params.organizationId));
  if (!profile.snapshotConfirmedAt) {
    throw new ApiError(409, 'CONFLICT', 'The client must confirm the business snapshot before a plan is shared.');
  }

  await onboardingRepository.savePlan(String(request.params.organizationId), body.planMarkdown, body.share, request.actor?.userId ?? null);
  response.json({ data: await onboardingRepository.find(String(request.params.organizationId)) });
});

onboardingRouter.post('/ops/:organizationId/invite', ...staff, async (request, response) => {
  const parsed = z.object({ email: z.string().email(), ttlHours: z.number().int().min(1).max(720).default(168) }).safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, 'VALIDATION_ERROR', 'A valid email is required.');

  const { rawToken, expiresAt } = await onboardingRepository.createInvite(
    String(request.params.organizationId),
    parsed.data.email,
    parsed.data.ttlHours,
  );

  // Returned once, to be pasted into the email the manager sends by hand. Not stored in plain text.
  response.status(201).json({
    data: { link: `/onboarding?invite=${rawToken}`, expiresAt: expiresAt.toISOString() },
  });
});

/* ------------------------------------------------------------------ public */

onboardingRouter.post('/accept', async (request, response) => {
  const { token } = AcceptInviteSchema.parse(request.body);

  const invite = await onboardingRepository.findInviteByToken(token);
  if (!invite || invite.usedAt || invite.expiresAt.getTime() < Date.now()) {
    // Deliberately indistinguishable: a bad token and an expired one look the same from outside.
    throw new ApiError(410, 'NOT_FOUND', 'This invitation is no longer valid. Ask your pod manager for a new link.');
  }

  await onboardingRepository.markInviteUsed(invite.id);
  await onboardingRepository.markViewed(invite.organizationId, null);

  response.json({ data: { organizationId: invite.organizationId } });
});

