/**
 * @gc3/validation — Zod schemas shared by the API and the web client.
 *
 * Rule: schemas live here, never inline in a route handler, so the
 * request contract has exactly one definition.
 */
import { z } from 'zod';
import type { ClientRole, OrganizationStatus, Role } from '@gc3/types';

export const uuidSchema = z.uuid('Must be a valid UUID');
export const emailSchema = z.email('Must be a valid email address').max(254);

export const organizationStatusSchema = z.enum([
  'PROSPECT',
  'ONBOARDING',
  'ACTIVE',
  'SUSPENDED',
  'CHURNED',
]) satisfies z.ZodType<OrganizationStatus>;

export const clientRoleSchema = z.enum([
  'CLIENT_OWNER',
  'CLIENT_TEAM_MEMBER',
  'CLIENT_APPROVER',
]) satisfies z.ZodType<ClientRole>;

export const roleSchema = z.enum([
  'CLIENT_OWNER',
  'CLIENT_TEAM_MEMBER',
  'CLIENT_APPROVER',
  'ACCOUNT_MANAGER',
  'OPERATIONS_MANAGER',
  'POD_MANAGER',
  'SPECIALIST',
  'FINANCE_MANAGER',
  'SALES_MANAGER',
  'MANAGEMENT',
  'PLATFORM_ADMIN',
  'AI_AGENT',
]) satisfies z.ZodType<Role>;

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

/** Query contract shared by every list endpoint. */
export const listQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  sort: z.enum(['createdAt', 'updatedAt', 'name']).default('createdAt'),
  direction: z.enum(['asc', 'desc']).default('desc'),
});

export type ListQueryInput = z.infer<typeof listQuerySchema>;

// ---------------------------------------------------------------------------
// Organizations (Phase 1)
// ---------------------------------------------------------------------------

export const organizationSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

/** Login contract. Password length is only bounded here; policy lives at set-password. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Password policy for credential *creation* (invite acceptance, resets).
 * Login stays permissive so policy changes never lock an existing user out.
 */
export const passwordPolicySchema = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(200, 'Use at most 200 characters')
  .refine((value) => /[A-Za-z]/.test(value), 'Include at least one letter')
  .refine((value) => /[0-9]/.test(value), 'Include at least one number');

/** Invite tokens are 32 random bytes, base64url encoded. */
export const inviteTokenSchema = z
  .string()
  .trim()
  .min(20, 'Invite token is too short')
  .max(200, 'Invite token is too long')
  .regex(/^[A-Za-z0-9_-]+$/, 'Invite token has an invalid format');

/** Route params for invite lifecycle operations: /organizations/:organizationId/memberships/:userId/invite. */
export const inviteLifecycleParamsSchema = z.object({
  organizationId: uuidSchema,
  userId: uuidSchema,
});

export type InviteLifecycleParams = z.infer<typeof inviteLifecycleParamsSchema>;

/** Route params for a membership: /organizations/:organizationId/memberships/:userId/roles. */
export const membershipParamsSchema = inviteLifecycleParamsSchema;

/**
 * Role changes are limited to the three client roles.
 *
 * Staff and agent roles are provisioned by the platform, not assigned by a tenant:
 * letting a client owner hand out `PLATFORM_ADMIN` would be a privilege-escalation
 * path, and the schema is the cheapest place to make that impossible.
 */
export const updateMembershipRolesSchema = z.object({
  roles: z
    .array(z.enum(['CLIENT_OWNER', 'CLIENT_TEAM_MEMBER', 'CLIENT_APPROVER']))
    .min(1, 'A member needs at least one role')
    .max(3, 'A member needs at most three roles')
    .refine((roles) => new Set(roles).size === roles.length, 'Roles must be unique'),
});

export type UpdateMembershipRolesInput = z.infer<typeof updateMembershipRolesSchema>;

/** `GET /ops/audit` — the security log, newest first. */
export const auditQuerySchema = paginationSchema.extend({
  organizationId: uuidSchema.optional(),
  action: z.string().trim().min(3).max(80).optional(),
  actorId: uuidSchema.optional(),
  since: z.iso.datetime({ offset: true }).optional(),
});

export const acceptInviteSchema = z.object({
  token: inviteTokenSchema,
  password: passwordPolicySchema,
});

export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;

// ---------------------------------------------------------------------------
// Phase 2 — service requests (Development Brief §5.2)
// ---------------------------------------------------------------------------

export const serviceRequestStatusSchema = z.enum([
  'DRAFT',
  'SUBMITTED',
  'TRIAGE',
  'IN_PROGRESS',
  'BLOCKED',
  'IN_REVIEW',
  'DELIVERED',
  'CLOSED',
  'CANCELLED',
]);

export const serviceRequestPrioritySchema = z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']);

export const deliverableStatusSchema = z.enum([
  'PENDING',
  'IN_PROGRESS',
  'IN_REVIEW',
  'APPROVED',
  'REJECTED',
  'RELEASED',
]);

export const serviceRequestIdParamsSchema = z.object({ requestId: uuidSchema });

export const deliverableParamsSchema = z.object({
  requestId: uuidSchema,
  deliverableId: uuidSchema,
});

/** Lowercase, hyphen-separated. Stable in URLs and safe to derive from a name. */
export const categorySlugSchema = z
  .string()
  .trim()
  .min(2, 'Slug is too short')
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

export const createServiceCategorySchema = z.object({
  name: z.string().trim().min(2, 'Give the category a name').max(120),
  /** Optional: derived from the name when omitted. */
  slug: categorySlugSchema.optional(),
  /** `null` is treated the same as omitted — an empty description. */
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
  /** Service-specific delivery commitment; null inherits the priority default. */
  slaDeliveryHours: z.coerce.number().int().min(1).max(8_760).nullable().optional(),
});

export type CreateServiceCategoryInput = z.infer<typeof createServiceCategorySchema>;

export const updateServiceCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    slug: categorySlugSchema.optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
    slaDeliveryHours: z.coerce.number().int().min(1).max(8_760).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

export type UpdateServiceCategoryInput = z.infer<typeof updateServiceCategorySchema>;

export const serviceCategoryIdParamsSchema = z.object({ categoryId: uuidSchema });

/** `GET /deliverables/:deliverableId/...` — workspace-level deliverable routes. */
export const deliverableIdParamsSchema = z.object({ deliverableId: uuidSchema });

export const listServiceCategoriesQuerySchema = z.object({
  /** `?includeInactive=true` also returns retired categories. */
  includeInactive: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export const createServiceRequestSchema = z.object({
  title: z.string().trim().min(3, 'Give the request a title').max(200),
  description: z.string().trim().min(10, 'Describe the work in a little more detail').max(20_000),
  categoryId: uuidSchema.optional(),
  assigneeId: uuidSchema.optional(),
  priority: serviceRequestPrioritySchema.default('NORMAL'),
  dueAt: z.coerce.date().optional(),
  /** Clients may submit straight away; DRAFT is the default. */
  status: z.enum(['DRAFT', 'SUBMITTED']).default('DRAFT'),
});

export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;

/** Partial update. `.refine` stops an empty body from being a silent no-op. */
export const updateServiceRequestSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(10).max(20_000).optional(),
    categoryId: uuidSchema.nullable().optional(),
    assigneeId: uuidSchema.nullable().optional(),
    priority: serviceRequestPrioritySchema.optional(),
    dueAt: z.coerce.date().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

export type UpdateServiceRequestInput = z.infer<typeof updateServiceRequestSchema>;

export const changeServiceRequestStatusSchema = z.object({
  status: serviceRequestStatusSchema,
  note: z.string().trim().max(1_000).optional(),
});

export const createRequestCommentSchema = z.object({
  body: z.string().trim().min(1, 'Write a comment').max(5_000),
  /** Staff-only note. Ignored for client actors by the route. */
  isInternal: z.boolean().default(false),
});

export const listServiceRequestsQuerySchema = paginationSchema.extend({
  status: serviceRequestStatusSchema.optional(),
  priority: serviceRequestPrioritySchema.optional(),
  categoryId: uuidSchema.optional(),
  requesterId: uuidSchema.optional(),
});

export type ListServiceRequestsQuery = z.infer<typeof listServiceRequestsQuerySchema>;

/** `GET /notifications/deliveries` — filters over the delivery audit. */
export const notificationQuerySchema = paginationSchema.extend({
  status: z.enum(['SENT', 'FAILED', 'SKIPPED']).optional(),
  kind: z
    .enum([
      'INVITATION',
      'RESENT',
      'DELIVERABLE_RELEASED',
      'REQUEST_STATUS_UPDATED',
      'SLA_RISK',
    ])
    .optional(),
  recipient: z.string().trim().min(1).max(254).optional(),
});

export type NotificationQuery = z.infer<typeof notificationQuerySchema>;

// ---------------------------------------------------------------------------
// Pods, routing and the operations console (Phase 3)
// ---------------------------------------------------------------------------

export const createPodSchema = z.object({
  name: z.string().trim().min(2, 'Give the pod a name').max(120),
  /** Optional: derived from the name when omitted. */
  slug: categorySlugSchema.optional(),
  description: z.string().trim().max(500).nullable().optional(),
  leadId: uuidSchema.nullable().optional(),
  /** Staff users to seat in the pod at creation time. */
  memberIds: z.array(uuidSchema).max(50).optional(),
});

export type CreatePodInput = z.infer<typeof createPodSchema>;

export const podIdParamsSchema = z.object({ podId: uuidSchema });

/** Seat a staff account in a pod. */
export const addPodMemberSchema = z.object({ userId: uuidSchema });

export const podMemberParamsSchema = z.object({ podId: uuidSchema, userId: uuidSchema });

// ---------------------------------------------------------------------------
// Internal tasks (Phase 3)
// ---------------------------------------------------------------------------

export const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE', 'CANCELLED']);

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Give the task a title').max(200),
  description: z.string().trim().max(2_000).nullable().optional(),
  assigneeId: uuidSchema.nullable().optional(),
  podId: uuidSchema.nullable().optional(),
  dueAt: z.coerce.date().nullable().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

/** Partial update; `.refine` stops an empty body from being a silent no-op. */
export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(2_000).nullable().optional(),
    status: taskStatusSchema.optional(),
    assigneeId: uuidSchema.nullable().optional(),
    podId: uuidSchema.nullable().optional(),
    dueAt: z.coerce.date().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'Provide at least one field' });

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const taskIdParamsSchema = z.object({ taskId: uuidSchema });

// ---------------------------------------------------------------------------
// Finance: subscriptions and invoices (Phase 4)
// ---------------------------------------------------------------------------

/** `PATCH /subscription` — a commercial decision, so it is explicit and audited. */
export const changeTierSchema = z.object({
  tierCode: z.string().trim().min(2).max(40).toUpperCase(),
});

export const invoiceIdParamsSchema = z.object({ invoiceId: uuidSchema });

/**
 * `POST /invoices/generate` — bills one calendar month.
 *
 * The period is optional and defaults to the previous complete month: billing the
 * month you are standing in produces an invoice that is already out of date.
 */
export const generateInvoiceSchema = z.object({
  period: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM')
    .optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export type GenerateInvoiceInput = z.infer<typeof generateInvoiceSchema>;

export const listInvoicesQuerySchema = paginationSchema.extend({
  status: z.enum(['DRAFT', 'ISSUED', 'PAID', 'OVERDUE', 'VOID']).optional(),
});

/**
 * Status changes are the money-moving part, so only forward transitions a human
 * would take are modelled: issue a draft, settle an issued/overdue invoice, void
 * anything that is not PAID.
 */
export const invoiceStatusTransitionSchema = z.object({
  status: z.enum(['ISSUED', 'PAID', 'VOID']),
  note: z.string().trim().max(500).optional(),
});

/**
 * Routing decision for a request. At least one field must be present; sending
 * `null` explicitly clears that assignment.
 */
export const assignRequestSchema = z
  .object({
    podId: uuidSchema.nullable().optional(),
    assigneeId: uuidSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide podId or assigneeId',
  });

export type AssignRequestInput = z.infer<typeof assignRequestSchema>;

/** `GET /ops/dashboard` — cross-tenant summary for platform operations. */
export const opsDashboardQuerySchema = z.object({
  queueLimit: z.coerce.number().int().min(1).max(100).default(20),
  /** Narrow the queue to one tenant without leaving the platform view. */
  organizationId: uuidSchema.optional(),
});

export type OpsDashboardQuery = z.infer<typeof opsDashboardQuerySchema>;

/**
 * `GET /ops/analytics` — the reporting window, in days.
 *
 * Bounded on purpose: an unbounded window would let a caller ask Postgres to
 * aggregate every row the platform has ever written.
 */
/**
 * `GET /ops/requests` and `GET /ops/deliverables` — the cross-tenant boards.
 *
 * `limit` is capped at 200: the console is a working surface, not an export, and
 * an unbounded list is how a dashboard query becomes an incident.
 */
export const opsBoardQuerySchema = z.object({
  status: z
    .enum([
      'DRAFT',
      'SUBMITTED',
      'TRIAGE',
      'IN_PROGRESS',
      'BLOCKED',
      'IN_REVIEW',
      'DELIVERED',
      'CLOSED',
      'CANCELLED',
    ])
    .optional(),
  organizationId: uuidSchema.optional(),
  podId: uuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export type OpsBoardQuery = z.infer<typeof opsBoardQuerySchema>;

/** `GET /ops/deliverables` — same shape, minus the request-only filters. */
export const opsDeliverableQuerySchema = z.object({
  status: z
    .enum(['PENDING', 'IN_PROGRESS', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'RELEASED'])
    .optional(),
  organizationId: uuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export type OpsDeliverableQuery = z.infer<typeof opsDeliverableQuerySchema>;

/**
 * `GET /ops/tasks` — the internal task board.
 *
 * `mine` is a flag rather than an id: the caller's own id comes from the token,
 * never from the query string, so "my tasks" cannot be pointed at someone else.
 */
export const opsTaskQuerySchema = z.object({
  status: z.enum(['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE', 'CANCELLED']).optional(),
  mine: z
    .union([z.literal('true'), z.literal('false'), z.boolean()])
    .transform((value) => value === true || value === 'true')
    .optional(),
  organizationId: uuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(300).default(100),
});

export type OpsTaskQuery = z.infer<typeof opsTaskQuerySchema>;

/** `GET /ops/notifications` and `GET /ops/catalogue` — bounded lists. */
export const opsListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export type OpsListQuery = z.infer<typeof opsListQuerySchema>;

export const analyticsQuerySchema = z.object({
  windowDays: z.coerce.number().int().min(7).max(365).default(90),
});

export const createDeliverableSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(1_000).optional(),
  fileUrl: z.url().max(500).optional(),
});

/**
 * Editing a deliverable always produces a new version. `changeNote` is the
 * optional "why" that lands on the version row rather than on the deliverable.
 */
export const updateDeliverableSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(1_000).nullable().optional(),
    fileUrl: z.url().max(500).nullable().optional(),
    changeNote: z.string().trim().max(500).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update',
  });

export type UpdateDeliverableInput = z.infer<typeof updateDeliverableSchema>;

/** `GET /deliverables/history` — released assets across the workspace. */
export const deliveryHistoryQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const changeDeliverableStatusSchema = z.object({
  status: deliverableStatusSchema,
});

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: organizationSlugSchema,
  timezone: z.string().trim().min(3).max(64).default('Asia/Kolkata'),
  region: z.string().trim().min(2).max(64).default('global'),
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export const updateOrganizationSchema = createOrganizationSchema
  .partial()
  .extend({ status: organizationStatusSchema.optional() });

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;

/** Route param contract for `/api/v1/organizations/:organizationId`. */
export const organizationIdParamsSchema = z.object({
  organizationId: uuidSchema,
});

// ---------------------------------------------------------------------------
// Tenant scope (Development Brief §12 — mandatory isolation input)
// ---------------------------------------------------------------------------

/** Header that carries the tenant scope for a request. */
export const ORGANIZATION_HEADER = 'x-organization-id' as const;

/**
 * Tenant scope is supplied by a header, not the body or the query string,
 * so it can be validated once in middleware and never trusted from a payload.
 */
export const tenantScopeSchema = z.object({
  [ORGANIZATION_HEADER]: uuidSchema,
});

export type TenantScopeInput = z.infer<typeof tenantScopeSchema>;

// ---------------------------------------------------------------------------
// Users & membership (Phase 1)
// ---------------------------------------------------------------------------

export const inviteUserSchema = z.object({
  email: emailSchema,
  fullName: z.string().trim().min(2).max(120),
  roles: z.array(clientRoleSchema).min(1).max(3),
});

export type InviteUserInput = z.infer<typeof inviteUserSchema>;

/**
 * Flattens a ZodError into the `details` array of the API error envelope.
 */
export function formatIssues(error: z.ZodError): { path: string; message: string }[] {
  return error.issues.map((issue) => ({
    path: issue.path.join('.') || '(root)',
    message: issue.message,
  }));
}

/**
 * `POST /demo-requests` — the public "Book a demo" form.
 *
 * Public and unauthenticated, so the shape is strict and every field is bounded: an
 * open endpoint that accepts arbitrary strings is an invitation to fill the database
 * with junk.
 */
export const demoRequestSchema = z.object({
  email: z.email().max(254),
  fullName: z.string().trim().min(2).max(120),
  companyName: z.string().trim().min(2).max(160),
  companySize: z.enum(['1-10', '11-50', '51-200', '201-1000', '1000+']),
  message: z.string().trim().max(1000).optional(),
  source: z.string().trim().max(40).optional(),
});

export type DemoRequestInput = z.infer<typeof demoRequestSchema>;

export * from './onboarding';
