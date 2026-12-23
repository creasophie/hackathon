# World Peace Goes Public

**What if peace went public?** The platform where people, knowledge, technology, creativity and resources
come together to build positive peace. It starts with a hackathon and continues as a collaborative process:
**Collect → Experiment → Realise**.

- Live: https://world-peace-goes-public-platform.vercel.app (Vercel project `world-peace-goes-public-platform`)
- Code: https://github.com/worldpeacegoespublic/hackathon. **Every push to `main` deploys to production.**
- Architecture and conventions: [`ARCHITECTURE.md`](ARCHITECTURE.md)
- Decisions still open: [`OPEN_QUESTIONS.md`](OPEN_QUESTIONS.md)

## For designers

The site is Next.js with Tailwind CSS v4. Where the look lives:

| What | Where |
|---|---|
| Colours, radius, spacing, fonts (design tokens) | [`src/app/globals.css`](src/app/globals.css): the `:root` block, read by role as described at the top of the file |
| Discipline colours (constellation, idea cloud) | [`src/lib/taxonomy.ts`](src/lib/taxonomy.ts) |
| Buttons, cards, badges, form fields, avatars, page headers | [`src/components/ui/`](src/components/ui) |
| Header, footer, menu | [`src/components/shell/`](src/components/shell) (menu items in `nav-config.ts`) |
| Pages | `src/app/<route>/page.tsx` |
| Images and art | [`public/`](public) |

Changing a token in `globals.css` changes it everywhere; prefer that over one-off colours in components.

Working on `main`:

1. Run the site locally (below) and check your change on desktop and mobile width.
2. `npm run typecheck && npm run lint` before you push. A broken build does not go live, but it blocks the next deploy.
3. Push to `main`. Vercel builds and publishes in about two minutes. If something looks wrong, the previous
   version can be restored with one click in the Vercel dashboard (Deployments → ⋯ → Promote).

For bigger redesigns, use a branch and a pull request so the organisers can look first.

The live site uses the production database. You never need its credentials: work against a local database.

## What is in it

| Area | Route | What it does |
|---|---|---|
| Vision | `/vision` | Short vision (building, positive peace, a movement that builds), the PEACE IPO origin |
| People | `/people`, `/join`, `/me`, `/people/invite` | Invitation-only joining (members invite up to three people, stewards without limit), a five-question profile, the community constellation (colour per field), list and filters |
| Themes | `/themes` | Anyone invited shares a theme or problem in a sentence or two; organisers select, group (subthemes), annotate and link experts. A colour-coded idea cloud (`?view=cloud`) with keyword, field and submitter filters; "Continue with this theme" starts a group around it |
| Experts | `/experts` | Experts present themselves or are suggested, propose a three-minute opening, link themes, give context to groups |
| Programme | `/programme` | The day organised by stage; a draft day format (stewards edit, everyone comments), questions for the opening circle; organisers add sessions, members suggest |
| Lab | `/lab` | Group conversation → transcript → AI summary and ≥3 directions → people choose → result |
| Venue | `/venue` | The chosen/preferred venue (editable by organisers), candidates, production checklist |
| Funding | `/funding` | Editable funding approach, budget, partners, offers of support, prize ideas (exploratory) |
| Results | `/results` | A growing archive: projects, prototypes, ideas, presentations, documentation, initiatives |
| Behind the scenes | `/organise`, `/decide`, `/groups`, `/docs`, `/activity`, `/art` | The organising team's tools, linked from the footer |

## Running locally

Node 22 (`.node-version`) and Postgres (on a Mac: `brew install postgresql@16 && brew services start postgresql@16`).

```bash
npm install
# Use a LOCAL database for development: .env.local points at production (Neon).
createdb wpgp_development
printf 'DATABASE_URL=postgresql://localhost/wpgp_development\nDATABASE_URL_UNPOOLED=postgresql://localhost/wpgp_development\n' > .env.development.local
npx drizzle-kit push        # create the schema locally
npm run db:seed             # key decisions, workstreams, themes…
npm run db:seed:demo        # optional: 24 fictional people (local databases only; --remove to delete)
npm run dev
```

`.env.development.local` wins over `.env.local` for `next dev`, `drizzle-kit` and the seed/QA scripts.
To deliberately target another database, export `DATABASE_URL`/`DATABASE_URL_UNPOOLED` in the shell.

Optional environment variables:

| Variable | Effect |
|---|---|
| `ANTHROPIC_API_KEY` | The Lab can summarise conversations with Claude directly (otherwise groups use their own AI via copy/paste) |
| `LAB_AI_MODEL` | Model for the Lab (default `claude-opus-5-5`) |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email verification, password reset and invitation emails |
| `ADMIN_EMAILS` | Comma-separated emails that become admin at registration (no invitation needed) |
| `APP_URL` | Base URL used in emailed links |

## Database migrations

The schema lives in `src/db/schema/*`. Changes for production are written as reviewed, additive SQL in
[`migrations/`](migrations) and applied once, after a backup or a Neon branch:

```bash
psql "$PRODUCTION_DATABASE_URL" -v ON_ERROR_STOP=1 -f migrations/0001_collaborative_platform.sql
```

Do not run `npm run db:push` (it uses `--force`) against production: drizzle-kit also reports a false
difference on composite primary keys (`upvotes`, `poll_votes`, `theme_speakers`) and would drop and re-create them.

## Checks

```bash
npm run typecheck
npm run lint
BASE=http://localhost:3000 node scripts/qa/collab-e2e.mjs   # 20 steps: invitations, profile, themes, experts, programme, funding, Lab, results, authorisation
BASE=http://localhost:3000 node scripts/qa/e2e.mjs          # 14 organising workflows
FULL=1 BASE=http://localhost:3000 node scripts/qa/shots.mjs /tmp/shots / /people   # desktop + mobile screenshots, flags horizontal overflow
```

Both end-to-end scripts write test data, so they refuse to run unless the database is local.
