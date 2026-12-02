import { z } from 'zod';

/** Ten answers, one schema, used by the client form and the API. */
export const DiscoveryAnswersSchema = z.object({
  companyNameAndWebsite: z.string().trim().min(1).max(300),
  industryAndBackground: z.string().trim().min(1).max(2000),
  productsOrServices: z.string().trim().min(1).max(2000),
  targetAudience: z.string().trim().min(1).max(1000),
  currentChallenges: z.string().trim().min(1).max(2000),
  businessGoals: z.string().trim().min(1).max(1000),
  projectRequirements: z.string().trim().min(1).max(2000),
  expectedOutcomes: z.string().trim().min(1).max(1000),
  existingTools: z.string().trim().max(1000).optional().or(z.literal('')),
  additionalInfo: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const UpdateWelcomeSchema = z.object({
  welcomeMessage: z.string().max(1000).optional(),
  podId: z.string().uuid().nullable().optional(),
  managerUserId: z.string().uuid().nullable().optional(),
  clientLogoUrl: z.string().url().max(500).nullable().optional(),
});

export const UpdateSnapshotSchema = z.object({
  snapshotMarkdown: z.string().min(1).max(20000),
  share: z.boolean().default(true),
});

export const UpdatePlanSchema = z.object({
  planMarkdown: z.string().min(1).max(20000),
  share: z.boolean().default(true),
});

export const AcceptInviteSchema = z.object({ token: z.string().min(20).max(200) });

export type DiscoveryAnswers = z.infer<typeof DiscoveryAnswersSchema>;
