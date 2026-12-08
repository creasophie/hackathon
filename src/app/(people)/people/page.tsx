import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { PersonCard } from "@/components/people/person-card";
import { Constellation } from "@/components/people/constellation";
import { filterPeople, getCommunity, peopleStats } from "@/lib/people";
import { getCurrentUser, isSteward } from "@/lib/session";
import { DISCIPLINE_COLOR, DISCIPLINES, PARTICIPATION_ROLES, ROLE_INFO, UNSPECIFIED } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "People" };

type SP = { q?: string; role?: string; discipline?: string };

const fieldCls = "rounded-[var(--radius-sm)] bg-ink-2 px-3 py-2.5 text-sm ring-1 ring-inset ring-line outline-none focus:ring-2 focus:ring-signal/70";

export default async function PeoplePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const role = sp.role && (PARTICIPATION_ROLES as readonly string[]).includes(sp.role) ? sp.role : undefined;
  const discipline = sp.discipline && (DISCIPLINES as readonly string[]).includes(sp.discipline) ? sp.discipline : undefined;
  const [me, community, stats] = await Promise.all([getCurrentUser(), getCommunity(), peopleStats()]);
  const people = filterPeople(community, { q, role, discipline });
  const filtered = Boolean(q || role || discipline);

  // Diversity strip: share of each field across the whole community (people can hold several).
  const segments = [
    ...DISCIPLINES.map((d) => ({ label: d as string, n: stats.disciplineCounts[d], color: DISCIPLINE_COLOR[d].light })),
    { label: "No field yet", n: stats.unspecified, color: UNSPECIFIED.light },
  ].filter((s) => s.n > 0);
  const totalMentions = segments.reduce((s, x) => s + x.n, 0);
  const fieldsPresent = DISCIPLINES.filter((d) => stats.disciplineCounts[d] > 0).length;

  return (
    <>
      <PageHeader
        eyebrow="The community"
        title="Who is here"
        lede="People who bring knowledge, experience and imagination. See what the group knows at a glance, and where you fit in."
        actions={
          me ? (
            <>
              {isSteward(me) ? <LinkButton href="/people/invite">Invite people</LinkButton> : null}
              <LinkButton href="/me#edit" variant="secondary">Edit my profile</LinkButton>
            </>
          ) : (
            <LinkButton href="/join">Joining is by invitation</LinkButton>
          )
        }
      />

      <Section>
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="eyebrow">People</p>
            <p className="display mt-1 text-4xl tabular-nums">{stats.total}</p>
          </div>
          <div>
            <p className="eyebrow">Fields represented</p>
            <p className="display mt-1 text-4xl tabular-nums">{fieldsPresent} <span className="text-xl text-ivory-mute">of {DISCIPLINES.length}</span></p>
          </div>
          <div>
            <p className="eyebrow">Contributing knowledge, not hacking</p>
            <p className="display mt-1 text-4xl tabular-nums">
              {stats.total - stats.roleCounts.participant}
              <span className="text-xl text-ivory-mute"> · {stats.roleCounts.participant} hacking</span>
            </p>
          </div>
        </div>

        {totalMentions > 0 ? (
          <div className="mb-8">
            <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`Fields across the community: ${segments.map((s) => `${s.label} ${s.n}`).join(", ")}`}>
              {segments.map((s) => (
                <div key={s.label} title={`${s.label}: ${s.n}`} style={{ flexGrow: s.n, background: s.color }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ivory-dim">
              {segments.map((s) => (
                <li key={s.label} className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: s.color }} />
                  {s.label} <span className="font-mono tabular-nums text-ivory-mute">{s.n}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {community.length ? (
          <Constellation
            meId={me?.id}
            people={community.map((p) => ({ id: p.id, name: p.name, handle: p.handle, organisation: p.organisation, roles: p.participationRoles, disciplines: p.disciplines }))}
          />
        ) : (
          <EmptyState title="The map fills as people join" body="Every invited person becomes a star here, placed near their field." />
        )}
        {stats.total > community.length ? (
          <p className="mt-3 text-xs text-ivory-mute">{stats.total - community.length} {stats.total - community.length === 1 ? "person has" : "people have"} chosen not to appear on the map; they are counted above.</p>
        ) : null}
      </Section>

      <Section eyebrow="List" title={filtered ? `${people.length} matching` : "Everyone"} id="list">
        <form action="/people#list" className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
          <label className="sr-only" htmlFor="q">Search</label>
          <input id="q" name="q" defaultValue={q} placeholder="Search name, organisation, contribution…" className={`w-full ${fieldCls}`} />
          <label className="sr-only" htmlFor="role">Role</label>
          <select id="role" name="role" defaultValue={role ?? ""} className={fieldCls}>
            <option value="">Any role</option>
            {PARTICIPATION_ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
          </select>
          <label className="sr-only" htmlFor="discipline">Field</label>
          <select id="discipline" name="discipline" defaultValue={discipline ?? ""} className={fieldCls}>
            <option value="">Any field</option>
            {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <button className="rounded-full bg-signal px-4 py-2.5 text-sm font-medium text-ink">Filter</button>
        </form>
        {filtered ? <p className="mb-4 text-sm"><Link href="/people#list" className="text-signal underline">Clear filters</Link></p> : null}
        {people.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((p) => <PersonCard key={p.id} p={p} />)}
          </div>
        ) : (
          <EmptyState
            title={filtered ? "Nobody matches yet" : "Nobody here yet"}
            body={filtered ? "Try fewer filters, or ask an organiser to invite someone with this background." : "The list fills as invited people join."}
            action={filtered ? <LinkButton href="/people#list" variant="secondary">Clear filters</LinkButton> : undefined}
          />
        )}
      </Section>
    </>
  );
}
