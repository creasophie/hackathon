-- 0005 · REQUIRED: "Are you taking part in the hackathon?" answer on sign-up
--
-- Adds users.attending_hackathon ('yes' | 'no' | 'maybe'). Existing members stay NULL (not answered).
--
-- Apply:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f migrations/0005_attending_hackathon.sql

BEGIN;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "attending_hackathon" text;
COMMIT;
