import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, LinkButton, PageHeader, Section, Stat } from "@/components/ui";
import { PersonCard } from "@/components/people/person-card";
import { listPeople, peopleStats } from "@/lib/people";
import { DISCIPLINES, PARTICIPATION_ROLES } from "@/db/schema";
import { pickArtwork } from "@/content/artworks";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "People" };

type SP = { q?: string; role?: string; discipline?: string; team?: string };

export default async function PeoplePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const role = sp.role && (PARTICIPATION_ROLES as readonly string[]).includes(sp.role) ? sp.role : undefined;
  const discipline = sp.discipline && (DISCIPLINES as readonly string[]).includes(sp.discipline) ? sp.discipline : undefined;
  const team = sp.team === "1";
  const [people, stats] = await Promise.all([listPeople({ q, role, discipline, team }), peopleStats()]);
  const filtered = Boolean(q || role || discipline || team);

  const href = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { q, role, discipline, team: team ? "1" : undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/people?${s}` : "/people";
  };
  const maxSkill = stats.topSkills[0]?.n ?? 1;

  return (
    <>
      <PageHeader
        eyebrow="Participation"
        title="The people building this"
        lede="Who's in, what they know and what they offer. Find collaborators, experts and a team."
        art={pickArtwork("people", "collective")?.src}
        actions={<LinkButton href="/join">Add yourself</LinkButton>}
      />

      <Section eyebrow="Expertise map" title="Who we are so far">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Members" value={stats.total} accent="var(--signal)" />
          <Stat label="Looking for team" value={stats.lookingForTeam} accent="var(--lime)" />
          <Stat label="Experts" value={stats.roleCounts.expert ?? 0} />
          <Stat label="Organisers" value={stats.roleCounts.organiser ?? 0} />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-3">By role</p>
            <div className="flex flex-wrap gap-2">
              {PARTICIPATION_ROLES.map((r) => (
                <Link key={r} href={href({ role: role === r ? undefined : r })} className={cn("rounded-full px-3 py-1.5 text-sm ring-1 ring-inset", role === r ? "bg-signal text-ink ring-signal" : "ring-line hover:ring-line-strong")}>
                  {r} <span className="font-mono text-xs opacity-70">{stats.roleCounts[r] ?? 0}</span>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="eyebrow mb-3">Top skills</p>
            {stats.topSkills.length ? (
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {stats.topSkills.map((s) => (
                  <Link key={s.label} href={href({ q: s.label })} className="text-ivory-dim hover:text-signal" style={{ fontSize: `${0.8 + (s.n / maxSkill) * 0.8}rem` }}>
                    {s.label}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ivory-mute">No skills listed yet.</p>
            )}
          </div>
        </div>
      </Section>

      <Section eyebrow="Directory" title={filtered ? `${people.length} matching` : "Everyone"}>
        <form action="/people" className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center">
          <input name="q" defaultValue={q} placeholder="Search name, headline, skills…" className="w-full rounded-[var(--radius-sm)] bg-ink-2 px-3.5 py-2.5 text-ivory ring-1 ring-inset ring-line outline-none focus:ring-2 focus:ring-signal/70" />
          <select name="role" defaultValue={role ?? ""} className="rounded-[var(--radius-sm)] bg-ink-2 px-3 py-2.5 ring-1 ring-inset ring-line">
            <option value="">Any role</option>
            {PARTICIPATION_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select name="discipline" defaultValue={discipline ?? ""} className="rounded-[var(--radius-sm)] bg-ink-2 px-3 py-2.5 ring-1 ring-inset ring-line">
            <option value="">Any discipline</option>
            {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="team" value="1" defaultChecked={team} className="size-4 accent-[var(--signal)]" /> Looking for team
          </label>
          <button className="rounded-full bg-signal px-4 py-2.5 text-sm font-medium text-ink">Filter</button>
        </form>
        {filtered ? <p className="mb-4 text-sm"><Link href="/people" className="text-signal underline">Clear filters</Link></p> : null}
        {people.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((p) => <PersonCard key={p.id} p={p} />)}
          </div>
        ) : (
          <EmptyState
            title={filtered ? "Nobody matches yet" : "Be the first"}
            body={filtered ? "Try fewer filters, or invite someone with these skills." : "The directory fills as people join."}
            action={<LinkButton href="/join">Join and add your profile</LinkButton>}
          />
        )}
      </Section>
    </>
  );
}
