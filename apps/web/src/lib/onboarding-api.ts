import type { OnboardingProfileDTO, OnboardingQueueRow, OnboardingStatus } from '@gc3/types';
import { request } from '@/lib/api-client';

/**
 * The Client's Digital Desk, from the browser.
 *
 * Every call goes through `request` in api-client so the bearer token and the tenant header are
 * attached in exactly one place — the same rule the rest of the portal follows.
 */

const base = '/onboarding';

export function fetchOnboarding(token: string, organizationId: string): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/me`, { token, organizationId });
}

export function markDeskViewed(token: string, organizationId: string): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/me/viewed`, { method: 'POST', token, organizationId, body: {} });
}

export interface DiscoveryPayload {
  readonly companyNameAndWebsite: string;
  readonly industryAndBackground: string;
  readonly productsOrServices: string;
  readonly targetAudience: string;
  readonly currentChallenges: string;
  readonly businessGoals: string;
  readonly projectRequirements: string;
  readonly expectedOutcomes: string;
  readonly existingTools?: string;
  readonly additionalInfo?: string;
}

export function submitDiscovery(
  token: string,
  organizationId: string,
  answers: DiscoveryPayload,
): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/me/discovery`, { method: 'POST', token, organizationId, body: answers });
}

export function confirmSnapshot(token: string, organizationId: string): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/me/snapshot/confirm`, { method: 'POST', token, organizationId, body: {} });
}

export function confirmPlan(token: string, organizationId: string): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/me/plan/confirm`, { method: 'POST', token, organizationId, body: {} });
}

/* ------------------------------------------------------------------- staff */

export function listOnboardingQueue(token: string, status?: OnboardingStatus): Promise<readonly OnboardingQueueRow[]> {
  const query = status ? `?status=${status}` : '';
  return request<readonly OnboardingQueueRow[]>(`${base}/ops${query}`, { token });
}

export function fetchOnboardingForStaff(token: string, organizationId: string): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/ops/${organizationId}`, { token });
}

export function updateWelcome(
  token: string,
  organizationId: string,
  body: { welcomeMessage?: string; podId?: string | null; managerUserId?: string | null },
): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/ops/${organizationId}/welcome`, { method: 'PATCH', token, body });
}

export function saveSnapshot(
  token: string,
  organizationId: string,
  snapshotMarkdown: string,
  share: boolean,
): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/ops/${organizationId}/snapshot`, {
    method: 'PATCH',
    token,
    body: { snapshotMarkdown, share },
  });
}

export function savePlan(
  token: string,
  organizationId: string,
  planMarkdown: string,
  share: boolean,
): Promise<OnboardingProfileDTO> {
  return request<OnboardingProfileDTO>(`${base}/ops/${organizationId}/plan`, {
    method: 'PATCH',
    token,
    body: { planMarkdown, share },
  });
}

export function createInvite(
  token: string,
  organizationId: string,
  email: string,
): Promise<{ link: string; expiresAt: string }> {
  return request<{ link: string; expiresAt: string }>(`${base}/ops/${organizationId}/invite`, {
    method: 'POST',
    token,
    body: { email },
  });
}
