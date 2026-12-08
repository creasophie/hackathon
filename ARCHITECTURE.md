# World Peace Goes Public — platform architecture & conventions

The platform is where people, knowledge and resources come together to build positive peace. It follows
the three-stage method **Collect → Experiment → Realize** (`METHOD_STAGES` in `src/lib/taxonomy.ts`):
the community and its themes (collect), group conversations in the Lab (experiment), results (realize).
The organising tools (tasks, decisions, docs) still live here, behind the scenes.

## Stack
- Next.js 16 App Router (Turbopack), React 19, TypeScript, Tailwind CSS v4. `cacheComponents` is OFF:
  classic dynamic rendering. Pages reading the session/db are dynamic automatically.
  Read `node_modules/next/dist/docs/` when unsure about an API — this Next version is newer than your training data.
- Postgres on Neon (Vercel Marketplace), Drizzle ORM via `pg` (`src/db/index.ts`). Env: `.env.local` (`DATABASE_URL`, `SESSION_SECRET`)
  points at PRODUCTION; develop against a local database via `.env.development.local` (see README). Production schema
  changes are reviewed SQL files in `migrations/`, never `db:push --force`.
- Auth: email + password (scrypt), signed JWT cookie (jose). `src/lib/session.ts`:
  `getCurrentUser()`, `requireUser(next)`, `requireSteward(next)`, `isSteward(user)`.
- Joining is by invitation (`src/lib/invitations.ts`): organisers create links (only a SHA-256 of the token is
  stored, shown once), optionally bound to one email, single- or multi-use, with expiry. `claimInvitation()` takes
  a use atomically. The first account and `ADMIN_EMAILS` need no invitation. `users.invited_by_id` records who invited whom.
- Mutations: Server Actions only (`"use server"` files named `actions.ts` next to the route). Return `ActionState`
  (`src/lib/action.ts`) for forms used with `useActionState`; call `revalidatePath()` after writes;
  call `logActivity()` (`src/lib/activity.ts`) for every meaningful mutation so the live pulse stays honest.
- Validate input server-side (zod available, or the helpers `str/optStr/optInt/parseList` in `src/lib/utils.ts`).
  Always check auth inside the action itself, never only in the UI.

## Permissions
Platform roles are `member | steward | admin` and are shown as such. Do not confuse them with the participation role "organiser" (how someone takes part, chosen by the person; it grants no rights).
- Visitors: read everything public.
- Members (signed in): create & edit their own items, comment, upvote, vote, take positions, join groups, claim tasks, offer contributions.
- Stewards / admins (`users.platform_role`): move items through formal states (decide proposals, confirm venue, schedule sessions,
  change partner/budget status, adopt themes, update key decisions). The FIRST registered user becomes admin;
  `ADMIN_EMAILS` (comma separated env) also grants admin at registration.

## Nothing is assumed confirmed
Date, venue, format, capacity, organisation, funding and themes are rows in `key_decisions`
(`src/lib/key-decisions.ts`). Never hard-code "15 January" or "De Beurs is confirmed" in UI copy —
read the key decision and show its status (open / proposed / decided). Accepting a proposal with
`resolvesKey` writes its `resolvesValue` into that key decision.

## Vocabulary and colour (`src/lib/taxonomy.ts`, client-safe)
- `PARTICIPATION_ROLES` + `ROLE_INFO` (label + one-line hint), `DISCIPLINES` (8 fields). Old fine-grained disciplines
  stay in the database untouched and are folded in on read with `normalizeDisciplines()`.
- Each discipline owns one categorical colour slot, validated for colour-vision deficiency on the light page and on
  the dark "sky" (`DISCIPLINE_COLOR[d].light / .dark`). Colour always comes with a second cue (label, position).
  Text never takes the series colour.

## Themes, experts, Lab
- `themes` are community submissions as well as curated themes: `status` proposed (under review) / adopted (selected) /
  archived (parked), `parent_id` makes a subtheme (one level), `discipline`, `expertise`, `curator_note`.
  `theme_speakers` links experts. `groups.theme_id`, `programme_sessions.theme_id/stage`, `projects.theme_id` connect the rest.
- `speakers` are experts: `talk_title` (three-minute opening) and `context` (given to groups and to the Lab AI).
  A member can create their own expert page (`speakers.user_id`).
- Lab (`src/lib/lab.ts`, `src/app/lab/*`): `conversations` (transcript, objectives, summary, `insights` jsonb,
  `summary_source` = `ai:<model>` or `manual`) and `directions` (suggested → shortlisted → selected | rejected,
  `source` ai/human, `project_id` once developed). Editors: creator, group members, organisers.
- AI is modular (`src/lib/ai/`): `LabAssistant` interface, `AnthropicLabAssistant` (official SDK, structured JSON
  output, server-side refusal fallback) when `ANTHROPIC_API_KEY` is set, and `manualPrompt()` for copy/paste into any
  AI otherwise. A `Transcriber` interface is reserved for audio. AI output is always labelled and editable; only people
  change a direction's status.
- `site_content` + `<EditableContent contentKey path />`: organisers edit explanatory copy in place (`CONTENT_DEFAULTS`
  in `src/lib/content.ts`).

## Directory ownership (parallel agents — only edit what you own)
| Area | Routes | Server code | Components | Schema file | Seed |
|---|---|---|---|---|---|
| Shell, design system, home, vision, art | `/`, `/vision`, `/art`, `/activity` | `src/lib/art*`, `src/lib/taxonomy.ts`, `src/lib/content.ts` | `src/components/ui/*`, `src/components/shell/*`, `src/components/art/*`, `src/components/home/*`, `src/components/method/*`, `src/components/content/*` | `content.ts` | — |
| People & registration | `/join`, `/login`, `/logout`, `/me`, `/people`, `/people/invite` | `src/lib/people.ts`, `src/lib/invitations.ts` | `src/components/people/*` | `people.ts` | `scripts/seed/demo-community.ts` (local only) |
| Organise | `/organise/**`, `/groups/**`, `/docs/**` | `src/lib/organise.ts` | `src/components/organise/*` | `organise.ts` | `scripts/seed/organise.ts` |
| Decide | `/decide/**` | `src/lib/decide.ts`, `src/lib/key-decisions.ts` | `src/components/decide/*` | `decide.ts` | `scripts/seed/decide.ts` |
| Programme, themes, experts | `/programme/**`, `/themes/**`, `/experts/**` | `src/lib/programme.ts` | `src/components/programme/*`, `src/components/themes/*`, `src/components/experts/*` | `programme.ts` | `scripts/seed/programme.ts` |
| Venue & funding | `/venue`, `/funding/**` (old `/resources/**` redirects) | `src/lib/resources.ts` | `src/components/resources/*` | `resources.ts` | `scripts/seed/resources.ts` |
| Lab | `/lab/**` | `src/lib/lab.ts`, `src/lib/ai/*` | `src/components/lab/*` | `lab.ts` | — |
| Results | `/results/**` | `src/lib/results.ts` | `src/components/results/*` | `results.ts` | `scripts/seed/results.ts` |

Shared and stable (ask the lead before changing): `src/db/index.ts`, `src/db/schema/_shared.ts`, `engagement.ts`,
`src/lib/{session,activity,utils,action,engagement}.ts`, `src/app/engagement-actions.ts`, `src/app/layout.tsx`.
Each area may ADD columns/tables to its own schema file, then run `npm run db:push`.
Register your seed function in `scripts/seed.ts` (one line in `steps`), and keep it idempotent.

## Shared building blocks
- UI: `@/components/ui` (Button, LinkButton, buttonClass, Card, CardLink, Badge, StatusBadge, Avatar, PageHeader,
  Section, EmptyState, Stat, Tabs, Progress) and `@/components/ui/form` (client: Field, Input, Textarea, Select,
  SubmitButton, FormMessage, ChipGroup).
- Engagement: `<Discussion targetType targetId path />` (server component, threaded comments) and
  `<UpvoteButton … />` (client, optimistic) with `getUpvotes()` / `getCommentCounts()` from `src/lib/engagement.ts`.
- Art: `src/content/artworks.ts` — `artworks`, `artists`, `getArtwork(slug)`, `pickArtwork(key, mood)`.
  Use `PageHeader art={pickArtwork("organise","collective")?.src}` to give each section its artwork.
- Formatting: `formatDate`, `formatDateTime`, `timeAgo`, `euro`, `humanize`, `slugify`, `uniqueSlug`.

## Visual language
Light and calm: paper ground (#fbfaf6), deep green-black text, green — the colour of the heart — for action
(`--signal` #0f7a4f), leaf green for "decided" (`--lime`), violet & cyan as secondary accents. Token names predate the
palette (`ink*` = ground/surfaces, `ivory*` = text); see the header of `globals.css`. Type: Geneva (system font, with
Segoe UI/Verdana fallbacks) for text and display, JetBrains Mono for labels (`.eyebrow`). The community constellation and
generative studies sit on a dark "sky" (`.sky`, `--sky-*`), inspired by colour-coded images of the universe.
Concise copy, little decoration, no stock photos, no doves, no globes-with-hands. Every empty state invites action.

## Quality bar
- No placeholder buttons: every button/link does something real or is not rendered.
- Every list has a real empty state with a call to action. Every form shows validation errors & pending state.
- Responsive from 360px. Keyboard accessible. `npm run typecheck` clean for your files.
- Do NOT run `next build` or start another dev server while other agents work: one shared dev server runs on
  http://localhost:3000. Test your pages there (curl, or Playwright via `npx playwright`).

## Running, testing, deploying
- Node 22 (`.node-version`; Tailwind v4 needs Node ≥ 20.19). `npm run dev`, `npm run db:push`, `npm run db:seed`.
- E2E (local database only): `node scripts/qa/collab-e2e.mjs` (20 steps for the collaborative platform) and
  `node scripts/qa/e2e.mjs` runs 14 signed-in organising workflows; then
  `node scripts/qa/cleanup-e2e.mjs` removes the test rows. `node scripts/qa/shots.mjs <outdir> <paths…>` screenshots
  desktop + mobile and flags horizontal overflow.
- Art: `node scripts/process-art.mjs <betsDir> <jvdeDir>` regenerates `public/art/**` and `src/content/artworks.ts`.
- Live: https://world-peace-goes-public-platform.vercel.app (Vercel project playground-amsterdam/world-peace-goes-public-platform, Neon Postgres).
  Production uses Neon; local development uses its own database (`.env.development.local`).
