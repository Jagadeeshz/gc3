/**
 * The Client's Digital Desk.
 *
 * The onboarding kit lives inside the portal rather than as a separate site: a link that renders a
 * client's business answers to whoever holds it is a leak, so the status lives against the tenant and
 * the "invite" only ever gets a signed-in person to the desk.
 */

export type OnboardingStatus =
  | 'INVITED'
  | 'VIEWED'
  | 'FORM_SUBMITTED'
  | 'SNAPSHOT_SHARED'
  | 'PLAN_SHARED'
  | 'ACTIVE';

export const ONBOARDING_STATUS_LABEL: Record<OnboardingStatus, string> = {
  INVITED: 'Invited',
  VIEWED: 'Viewed',
  FORM_SUBMITTED: 'Form submitted',
  SNAPSHOT_SHARED: 'Snapshot shared',
  PLAN_SHARED: 'Plan shared',
  ACTIVE: 'Active',
};

export interface OnboardingDiscoveryAnswers {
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

export interface OnboardingProfileDTO {
  readonly organizationId: string;
  readonly status: OnboardingStatus;
  readonly welcomeMessage: string | null;
  readonly clientLogoUrl: string | null;
  readonly pod: { readonly id: string; readonly name: string } | null;
  readonly manager: { readonly id: string; readonly name: string; readonly role: string; readonly initials: string } | null;
  readonly discoveryAnswers: OnboardingDiscoveryAnswers | null;
  readonly discoverySubmittedAt: string | null;
  readonly snapshotMarkdown: string | null;
  readonly snapshotSharedAt: string | null;
  readonly snapshotConfirmedAt: string | null;
  readonly planMarkdown: string | null;
  readonly planSharedAt: string | null;
  readonly planConfirmedAt: string | null;
}

export interface OnboardingQueueRow {
  readonly organizationId: string;
  readonly organization: string;
  readonly status: OnboardingStatus;
  readonly pod: string | null;
  readonly manager: string | null;
  readonly discoverySubmittedAt: string | null;
  readonly updatedAt: string;
}
