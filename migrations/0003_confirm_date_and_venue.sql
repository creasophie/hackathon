-- 0003 · OPTIONAL data update: date and venue as stated on the website (December 2026)
--
-- Run this only once the organisers agree that the date and venue are decided. It changes the
-- two key decisions the site reads (the home hero and the programme page read the same words).
-- It only touches rows that still hold the original seed values, so a decision the community
-- has already changed is left alone.
--
-- Apply:  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f migrations/0003_confirm_date_and_venue.sql

BEGIN;
UPDATE "key_decisions" SET "value" = 'Friday 22 January 2027, 13:00 to 17:00', "status" = 'decided'
  WHERE "key" = 'date' AND "value" = 'Mid-January 2027 (to be decided)';
UPDATE "key_decisions" SET "value" = 'De Waag Society, Amsterdam', "status" = 'decided'
  WHERE "key" = 'venue' AND "value" = 'De Beurs, Amsterdam (envisioned, not confirmed)';
COMMIT;
