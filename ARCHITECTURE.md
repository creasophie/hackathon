# World Peace Goes Public — platform architecture & conventions

The platform is the organising mechanism of the hackathon: people, teams, tasks, decisions,
programme, venue, partners, budget and results all live here as real, persistent data.

## Stack
- Next.js 16 App Router (Turbopack), React 19, TypeScript, Tailwind CSS v4. `cacheComponents` is OFF:
  classic dynamic rendering. Pages reading the session/db are dynamic automatically.
  Read `node_modules/next/dist/docs/` when unsure about an API — this Next version is newer than your training data.
- Postgres on Neon (Vercel Marketplace), Drizzle ORM via `pg` (`src/db/index.ts`). Env: `.env.local` (`DATABASE_URL`, `SESSION_SECRET`).
- Auth: email + password (scrypt), signed JWT cookie (jose). `src/lib/session.ts`:
  `getCurrentUser()`, `requireUser(next)`, `requireSteward(next)`, `isSteward(user)`.
- Mutations: Server Actions only (`"use server"` files named `actions.ts` next to the route). Return `ActionState`
  (`src/lib/action.ts`) for forms used with `useActionState`; call `revalidatePath()` after writes;
  call `logActivity()` (`src/lib/activity.ts`) for every meaningful mutation so the live pulse stays honest.
- Validate input server-side (zod available, or the helpers `str/optStr/optInt/parseList` in `src/lib/utils.ts`).
  Always check auth inside the action itself, never only in the UI.

## Permissions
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

## Directory ownership (parallel agents — only edit what you own)
| Area | Routes | Server code | Components | Schema file | Seed |
|---|---|---|---|---|---|
| Shell, design system, home, vision, art | `/`, `/vision`, `/art`, `/activity` | `src/lib/art*` | `src/components/ui/*`, `src/components/shell/*`, `src/components/art/*`, `src/components/home/*` | — | — |
| People & registration | `/join`, `/login`, `/logout`, `/me`, `/people` | `src/lib/people.ts` | `src/components/people/*` | `people.ts` | `scripts/seed/people.ts` |
| Organise | `/organise/**`, `/groups/**`, `/docs/**` | `src/lib/organise.ts` | `src/components/organise/*` | `organise.ts` | `scripts/seed/organise.ts` |
| Decide | `/decide/**` | `src/lib/decide.ts`, `src/lib/key-decisions.ts` | `src/components/decide/*` | `decide.ts` | `scripts/seed/decide.ts` |
| Programme | `/programme/**` | `src/lib/programme.ts` | `src/components/programme/*` | `programme.ts` | `scripts/seed/programme.ts` |
| Resources | `/resources/**` | `src/lib/resources.ts` | `src/components/resources/*` | `resources.ts` | `scripts/seed/resources.ts` |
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
Dark ink ground, ivory text, signal orange (#FF5B1F) for action, lime (#D4F25A) for "done/decided",
violet & cyan as secondary data colours. Display type: Instrument Serif (`.display`), UI: Inter Tight,
data/labels: JetBrains Mono (`.eyebrow`, `font-mono`). Curated artworks carry the storytelling.
No stock photos, no doves, no globes-with-hands, no NGO clichés. Every empty state invites action.

## Quality bar
- No placeholder buttons: every button/link does something real or is not rendered.
- Every list has a real empty state with a call to action. Every form shows validation errors & pending state.
- Responsive from 360px. Keyboard accessible. `npm run typecheck` clean for your files.
- Do NOT run `next build` or start another dev server while other agents work: one shared dev server runs on
  http://localhost:3000. Test your pages there (curl, or Playwright via `npx playwright`).

## Running, testing, deploying
- Node 22 (`.node-version`; Tailwind v4 needs Node ≥ 20.19). `npm run dev`, `npm run db:push`, `npm run db:seed`.
- E2E: `node scripts/qa/e2e.mjs` (BASE=<url> to target a deployment) runs 14 signed-in workflows; then
  `node scripts/qa/cleanup-e2e.mjs` removes the test rows. `node scripts/qa/shots.mjs <outdir> <paths…>` screenshots
  desktop + mobile and flags horizontal overflow.
- Art: `node scripts/process-art.mjs <betsDir> <jvdeDir>` regenerates `public/art/**` and `src/content/artworks.ts`.
- Live: https://world-peace-goes-public-platform.vercel.app (Vercel project playground-amsterdam/world-peace-goes-public-platform, Neon Postgres).
  Dev and production currently share one database.
