-- World Peace Goes Public: database changes 0002 to 0005 in one safe script.
-- Only ADDS things (columns, one table). Nothing is dropped. Safe to run twice: each step checks first.
-- Run in the Neon SQL editor of the ORIGINAL database, BEFORE the new code goes live.
-- Not included: 0003 (optional text update of date and venue).

BEGIN;

-- 0002: name hidden option, idea credit, consent, join requests
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='credit_ideas') THEN
    ALTER TABLE "users" ADD COLUMN "credit_ideas" boolean DEFAULT false NOT NULL;
    -- people who exist today already have their ideas shown with their name
    UPDATE "users" SET "credit_ideas" = true;
  END IF;
END $$;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "show_name" boolean DEFAULT true NOT NULL;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "consent_at" timestamp with time zone;

CREATE TABLE IF NOT EXISTS "join_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"about" text,
	"disciplines" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"extra" text,
	"show_name" boolean DEFAULT true NOT NULL,
	"credit_ideas" boolean DEFAULT false NOT NULL,
	"consent_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"decided_by_id" uuid,
	"decided_at" timestamp with time zone,
	"invitation_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='join_requests_decided_by_id_users_id_fk') THEN
    ALTER TABLE "join_requests" ADD CONSTRAINT "join_requests_decided_by_id_users_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS "join_requests_status_idx" ON "join_requests" USING btree ("status","created_at");

-- 0004: per-idea choice to show the submitter's name
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='themes' AND column_name='credit_name') THEN
    ALTER TABLE "themes" ADD COLUMN "credit_name" boolean NOT NULL DEFAULT false;
    UPDATE "themes" t SET "credit_name" = true
      FROM "users" u WHERE u."id" = t."proposed_by_id" AND u."credit_ideas" = true;
  END IF;
END $$;

-- 0005: "are you taking part in the hackathon?" (yes / no / maybe)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "attending_hackathon" text;

COMMIT;
