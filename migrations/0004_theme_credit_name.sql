-- 0004 · REQUIRED: per-idea choice to show the submitter's name
--
-- Adds themes.credit_name. Existing themes keep today's behaviour: they show a name only when the
-- submitter had "credit me by name" switched on in their profile.
--
-- Apply:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f migrations/0004_theme_credit_name.sql

BEGIN;
ALTER TABLE "themes" ADD COLUMN IF NOT EXISTS "credit_name" boolean NOT NULL DEFAULT false;
UPDATE "themes" t SET "credit_name" = true
  FROM "users" u WHERE u."id" = t."proposed_by_id" AND u."credit_ideas" = true AND t."credit_name" = false;
COMMIT;
