-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('INVITED', 'VIEWED', 'FORM_SUBMITTED', 'SNAPSHOT_SHARED', 'PLAN_SHARED', 'ACTIVE');

-- CreateTable
CREATE TABLE "onboarding_profiles" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "status" "OnboardingStatus" NOT NULL DEFAULT 'INVITED',
    "welcome_message" TEXT,
    "pod_id" UUID,
    "manager_user_id" UUID,
    "client_logo_url" VARCHAR(500),
    "discovery_answers" JSONB,
    "discovery_submitted_at" TIMESTAMPTZ(3),
    "snapshot_markdown" TEXT,
    "snapshot_shared_at" TIMESTAMPTZ(3),
    "snapshot_confirmed_at" TIMESTAMPTZ(3),
    "plan_markdown" TEXT,
    "plan_shared_at" TIMESTAMPTZ(3),
    "plan_confirmed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "onboarding_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_invites" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "email" VARCHAR(200) NOT NULL,
    "token_hash" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_invites_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_profiles_organization_id_key" ON "onboarding_profiles"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_invites_token_hash_key" ON "onboarding_invites"("token_hash");

-- CreateIndex
CREATE INDEX "onboarding_invites_organization_id_idx" ON "onboarding_invites"("organization_id");

-- AddForeignKey
ALTER TABLE "onboarding_profiles" ADD CONSTRAINT "onboarding_profiles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Backfill: an existing client is already onboarded. Without this every live tenant
-- would be dragged back into an onboarding flow it finished long ago.
INSERT INTO "onboarding_profiles" ("id", "organization_id", "status", "updated_at")
SELECT gen_random_uuid(), "id", 'ACTIVE', CURRENT_TIMESTAMP
FROM "organizations"
WHERE "deleted_at" IS NULL
ON CONFLICT ("organization_id") DO NOTHING;
