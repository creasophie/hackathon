-- 0002 · Join requests with steward approval, name hidden option, idea credit, consent (December 2026)
--
-- Additive only: one new table, three new columns on "users". Nothing is dropped or rewritten.
-- Apply (after a backup / Neon branch):  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f migrations/0002_join_requests_and_privacy.sql
--
-- Existing people: show_name stays true (nothing changes for them). credit_ideas is set to true for
-- everyone who exists today, because their ideas are already shown with their name; new accounts
-- start at false and choose on the join form.

BEGIN;

ALTER TABLE "users" ADD COLUMN "show_name" boolean DEFAULT true NOT NULL;
ALTER TABLE "users" ADD COLUMN "credit_ideas" boolean DEFAULT false NOT NULL;
ALTER TABLE "users" ADD COLUMN "consent_at" timestamp with time zone;
UPDATE "users" SET "credit_ideas" = true;

CREATE TABLE "join_requests" (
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
ALTER TABLE "join_requests" ADD CONSTRAINT "join_requests_decided_by_id_users_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
CREATE INDEX "join_requests_status_idx" ON "join_requests" USING btree ("status","created_at");

COMMIT;
