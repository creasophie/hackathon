# World Peace Goes Public: redesign handover

Branch: `redesign` (never merge into `main` without a database backup).
Her typographic site is ported into the existing Next.js platform. Engine, auth and data model are unchanged apart from the items below.

## What changed
- Design: paper, navy and pen red tokens, Archivo, Space Grotesk and IBM Plex Mono, square corners, 2px rules, field colours, pen sketches and the scroll hero (`src/lib/sketch`, `src/components/home/hero.tsx`).
- Shell: bar plus full screen menu. Stewards see "Requests to join (n)".
- Joining: request, steward approves, invitation goes out automatically (email if `RESEND_API_KEY` is set, otherwise the steward gets a one time link).
- Privacy: show name or expertise only, credit ideas or not, consent checkbox, `/privacy`. Hidden names show as "Anonymous" everywhere.
- No limit of three expertise fields. Constellation: one dot per person, lines to all fields.
- Access: open for Vision, People, Themes, Experts, Lab, Funding, Results and the Programme outline. Members only: Programme details (sessions, circle questions, challenges, schedule) and Venue.

## Database (additive only)
- `migrations/0002_join_requests_and_privacy.sql`: required. Adds `join_requests` and user columns `show_name`, `credit_ideas`, `consent_at`. Existing users get `credit_ideas = true` so current attribution stays.
- `migrations/0003_confirm_date_and_venue.sql`: optional. Sets date and venue to 22 Jan 2027, De Waag Society, only if still at seed values.
- Take a Neon branch or backup first. Never run `db:push --force` on production.

## Environment variables
`PRIVACY_ORGANISATION`, `PRIVACY_CONTACT`, `PRIVACY_RETENTION` (privacy page placeholders), `RESEND_API_KEY`, `EMAIL_FROM`.

## To fill in
The privacy text needs the real organisation, contact and retention period, and a legal check.

## Verified
tsc clean, eslint 0 errors, production build passes, join flow and access rules tested end to end on the production build, 390 and 1440 wide, no console errors, no horizontal scroll.
