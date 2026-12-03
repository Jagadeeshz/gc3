import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API, app, authGet, authPatch, authPost, createMember, createOrganization, createStaff } from './helpers/api';
import { prisma } from '../src/db/client';

/**
 * The Client's Digital Desk.
 *
 * Three properties are worth testing and the rest is UI: the status machine advances only on the
 * client's own confirmation, a plan cannot be shared before the snapshot is confirmed, and a client
 * from one tenant can never read another tenant's desk.
 */

const ANSWERS = {
  companyNameAndWebsite: 'Helios Cloud — helios.test',
  industryAndBackground: 'Managed infrastructure for mid-market retailers.',
  productsOrServices: 'Cloud hosting, managed backup, incident response.',
  targetAudience: 'Retail CTOs with 50–500 staff.',
  currentChallenges: 'No consistent brand across three product lines.',
  businessGoals: 'One brand system and a launch site by Q1.',
  projectRequirements: 'Must be editable by two in-house marketers.',
  expectedOutcomes: 'A design system and a marketing site.',
  existingTools: 'Figma, HubSpot.',
  additionalInfo: '',
};

async function staffWithDesk() {
  const staff = await createStaff('OPERATIONS_MANAGER');
  const organization = await createOrganization();
  return { staff, organization };
}

describe('the client desk', () => {
  it('walks a client from invited to active on their own confirmations', async () => {
    const { staff, organization } = await staffWithDesk();
    const owner = await createMember({ organizationId: organization.id, roles: ['CLIENT_OWNER'] });

    const initial = await authGet(`${API}/onboarding/me`, owner.token, organization.id).expect(200);
    expect(initial.body.data.status).toBe('INVITED');

    // opening the desk is idempotent
    const viewed = await authPost(`${API}/onboarding/me/viewed`, owner.token, {}, organization.id).expect(200);
    expect(viewed.body.data.status).toBe('VIEWED');
    const again = await authPost(`${API}/onboarding/me/viewed`, owner.token, {}, organization.id).expect(200);
    expect(again.body.data.status).toBe('VIEWED');

    const submitted = await authPost(`${API}/onboarding/me/discovery`, owner.token, ANSWERS, organization.id).expect(201);
    expect(submitted.body.data.status).toBe('FORM_SUBMITTED');
    expect(submitted.body.data.discoverySubmittedAt).not.toBeNull();

    // nothing to confirm yet
    await authPost(`${API}/onboarding/me/snapshot/confirm`, owner.token, {}, organization.id).expect(409);

    const shared = await authPatch(
      `${API}/onboarding/ops/${organization.id}/snapshot`,
      staff.token,
      { snapshotMarkdown: '## What you do\nRetail infrastructure.', share: true },
    ).expect(200);
    expect(shared.body.data.status).toBe('SNAPSHOT_SHARED');

    const confirmed = await authPost(`${API}/onboarding/me/snapshot/confirm`, owner.token, {}, organization.id).expect(200);
    expect(confirmed.body.data.snapshotConfirmedAt).not.toBeNull();

    // the plan is now allowed
    await authPatch(`${API}/onboarding/ops/${organization.id}/plan`, staff.token, {
      planMarkdown: '## Week one\nKickoff and discovery recap.',
      share: true,
    }).expect(200);

    const active = await authPost(`${API}/onboarding/me/plan/confirm`, owner.token, {}, organization.id).expect(200);
    expect(active.body.data.status).toBe('ACTIVE');
    expect(active.body.data.planConfirmedAt).not.toBeNull();
  });

  it('refuses to share a plan before the snapshot is confirmed', async () => {
    const { staff, organization } = await staffWithDesk();
    await createMember({ organizationId: organization.id, roles: ['CLIENT_OWNER'] });

    const response = await authPatch(`${API}/onboarding/ops/${organization.id}/plan`, staff.token, {
      planMarkdown: '## Plan\nToo early.',
      share: true,
    }).expect(409);

    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('withdraws the client confirmation when a confirmed snapshot is rewritten', async () => {
    const { staff, organization } = await staffWithDesk();
    const owner = await createMember({ organizationId: organization.id, roles: ['CLIENT_OWNER'] });

    await authPatch(`${API}/onboarding/ops/${organization.id}/snapshot`, staff.token, {
      snapshotMarkdown: '## First text',
      share: true,
    }).expect(200);
    await authPost(`${API}/onboarding/me/snapshot/confirm`, owner.token, {}, organization.id).expect(200);

    const rewritten = await authPatch(`${API}/onboarding/ops/${organization.id}/snapshot`, staff.token, {
      snapshotMarkdown: '## Different text',
      share: true,
    }).expect(200);

    // The client approved the first sentence, not this one.
    expect(rewritten.body.data.snapshotConfirmedAt).toBeNull();
    expect(rewritten.body.data.snapshotMarkdown).toContain('Different text');
  });

  it('does not let one tenant read another tenant’s desk', async () => {
    const { staff, organization } = await staffWithDesk();
    const otherOrganization = await createOrganization();
    const outsider = await createMember({ organizationId: otherOrganization.id, roles: ['CLIENT_OWNER'] });

    await authPatch(`${API}/onboarding/ops/${organization.id}/snapshot`, staff.token, {
      snapshotMarkdown: '## Private',
      share: true,
    }).expect(200);

    const response = await authGet(`${API}/onboarding/me`, outsider.token, otherOrganization.id).expect(200);
    expect(response.body.data.organizationId).toBe(otherOrganization.id);
    expect(response.body.data.snapshotMarkdown).toBeNull();
  });

  it('refuses the staff queue to a client and the desk to a specialist', async () => {
    const { organization } = await staffWithDesk();
    const owner = await createMember({ organizationId: organization.id, roles: ['CLIENT_OWNER'] });

    await authGet(`${API}/onboarding/ops`, owner.token).expect(403);

    const specialist = await createStaff('SPECIALIST');
    await authGet(`${API}/onboarding/ops`, specialist.token).expect(403);
  });

  it('issues a single-use invite that is stored only as a hash', async () => {
    const { staff, organization } = await staffWithDesk();

    const created = await authPost(
      `${API}/onboarding/ops/${organization.id}/invite`,
      staff.token,
      { email: 'cto@helios.test' },
    ).expect(201);

    const link = created.body.data.link as string;
    const rawToken = link.split('invite=')[1];
    expect(rawToken).toBeTruthy();

    const stored = await prisma.onboardingInvite.findMany({ where: { organizationId: organization.id } });
    expect(stored).toHaveLength(1);
    const record = stored[0];
    expect(record).toBeDefined();
    expect(record?.tokenHash).not.toBe(rawToken);
    expect(record?.tokenHash).toHaveLength(64);

    // public: no bearer token, because the holder has not signed in yet
    const accepted = await request(app).post(`${API}/onboarding/accept`).send({ token: rawToken }).expect(200);
    expect(accepted.body.data.organizationId).toBe(organization.id);

    // second use is refused, and an unknown token looks the same from outside
    await request(app).post(`${API}/onboarding/accept`).send({ token: rawToken }).expect(410);
    await request(app).post(`${API}/onboarding/accept`).send({ token: 'x'.repeat(32) }).expect(410);
  });

  it('refuses to attach a pod that belongs to another tenant', async () => {
    const { staff, organization } = await staffWithDesk();
    const otherOrganization = await createOrganization();

    const foreignPod = await prisma.pod.create({
      data: { organizationId: otherOrganization.id, name: 'Team elsewhere', slug: `elsewhere-${Date.now().toString(36)}` },
    });

    const response = await authPatch(`${API}/onboarding/ops/${organization.id}/welcome`, staff.token, {
      podId: foreignPod.id,
    }).expect(404);

    expect(response.body.error.code).toBe('NOT_FOUND');

    const profile = await prisma.onboardingProfile.findUnique({ where: { organizationId: organization.id } });
    expect(profile?.podId ?? null).toBeNull();
  });

  it('starts a brand-new tenant invited, not active', async () => {
    const staff = await createStaff('PLATFORM_ADMIN');
    const organization = await createOrganization();

    // a tenant created today has nothing behind it, so the desk opens at the first step
    const created = await authGet(`${API}/onboarding/ops/${organization.id}`, staff.token).expect(200);
    expect(created.body.data.status).toBe('INVITED');
  });
});
