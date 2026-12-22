import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, EmptyState, LinkButton, Section } from "@/components/ui";
import { activityForUser, getPersonByHandle, groupsForUser, themesByUser } from "@/lib/people";
import { DISCIPLINE_COLOR, ROLE_INFO, normalizeDisciplines } from "@/lib/taxonomy";
import { getCurrentUser } from "@/lib/session";
import { setPlatformRoleAction } from "../../actions";
import { formatDate, timeAgo } from "@/lib/utils";
import { ANONYMOUS } from "@/lib/privacy";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPersonByHandle((await params).handle);
  return { title: p?.isPublic ? (p.showName ? p.name : ANONYMOUS) : "Profile" };
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-2">{label}</p>
      <div className="whitespace-pre-line leading-relaxed text-ivory-dim">{children}</div>
    </div>
  );
}

export default async function PersonPage({ params }: Props) {
  const { handle } = await params;
  const [p, me] = await Promise.all([getPersonByHandle(handle), getCurrentUser()]);
  const isMe = me?.id === p?.id;
  if (!p || (!p.isPublic && !isMe)) notFound();
  const [myGroups, recent, submitted] = await Promise.all([groupsForUser(p.id), activityForUser(p.id), themesByUser(p.id)]);
  const disciplines = normalizeDisciplines(p.disciplines);
  // Someone who chose to show expertise only is shown without name, organisation, story, groups or activity.
  const anon = !p.showName && !isMe;
  const shownName = anon ? ANONYMOUS : p.name;
  const showSubmitted = p.creditIdeas && !anon;

  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-6 pt-28 pb-10 sm:pt-36">
          <Avatar seed={p.avatarSeed} name={shownName} size={104} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">Member since {formatDate(p.createdAt)}{!p.isPublic ? " · hidden from directory" : ""}</p>
            <h1 className="display text-[clamp(2.4rem,6vw,4.5rem)]">{shownName}</h1>
            {p.organisation && !anon ? <p className="mt-1 text-lg text-ivory-dim">{p.organisation}</p> : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.participationRoles.map((r) => <Badge key={r} tone="signal">{ROLE_INFO[r]?.label ?? r}</Badge>)}
              {p.platformRole !== "member" ? <Badge tone="violet">{p.platformRole === "steward" ? "Steward" : "Admin"}</Badge> : null}
            </div>
          </div>
          {isMe ? <LinkButton href="/me#edit" variant="secondary" size="sm">Edit profile</LinkButton> : null}
          {me?.platformRole === "admin" && !isMe ? (
            <form action={setPlatformRoleAction} className="flex items-center gap-2">
              <input type="hidden" name="userId" value={p.id} />
              <label htmlFor="role" className="eyebrow">Platform role</label>
              <select id="role" name="role" defaultValue={p.platformRole} className="rounded-full bg-ink-2 px-3 py-1.5 text-sm ring-1 ring-inset ring-line">
                <option value="member">Member</option>
                <option value="steward">Steward</option>
                <option value="admin">Admin</option>
              </select>
              <button type="submit" className="rounded-full bg-ivory/8 px-3.5 py-1.5 text-sm ring-1 ring-inset ring-line-strong hover:bg-ivory/14">Save role</button>
            </form>
          ) : null}
        </div>
      </header>

      <Section>
        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="grid content-start gap-8">
            {p.offer ? <Block label="Can contribute">{p.offer}</Block> : null}
            {disciplines.length ? (
              <div>
                <p className="eyebrow mb-2">Field</p>
                <div className="flex flex-wrap gap-2">
                  {disciplines.map((d) => (
                    <Link key={d} href={`/people?discipline=${encodeURIComponent(d)}`} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ring-1 ring-inset ring-line hover:ring-line-strong">
                      <span aria-hidden className="size-2.5 rounded-full" style={{ background: DISCIPLINE_COLOR[d].light }} />
                      {d}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            {p.bio && !anon ? <Block label="About">{p.bio}</Block> : null}
            {showSubmitted && submitted.length ? (
              <div>
                <p className="eyebrow mb-2">Themes shared</p>
                <ul className="grid gap-1.5">
                  {submitted.map((t) => (
                    <li key={t.id}><Link href={`/themes/${t.slug}`} className="hover:text-signal">{t.title}</Link></li>
                  ))}
                </ul>
              </div>
            ) : null}
            {!p.offer && !disciplines.length && !(p.bio && !anon) && !(showSubmitted && submitted.length) ? (
              <EmptyState title="Profile still forming" body={isMe ? "Add your field and what you can contribute so others can find you." : "This person hasn't filled in much yet."} action={isMe ? <LinkButton href="/me#edit">Complete profile</LinkButton> : undefined} />
            ) : null}
          </div>
          <div className="grid content-start gap-4">
            {anon ? null : (<>
            <Card>
              <p className="eyebrow mb-3">Groups</p>
              {myGroups.length ? (
                <ul className="grid gap-2">
                  {myGroups.map((g) => (
                    <li key={g.id} className="flex items-center justify-between gap-2">
                      <Link href={`/groups/${g.slug}`} className="hover:text-signal">{g.name}</Link>
                      <Badge tone={g.role === "lead" ? "lime" : "muted"}>{g.role}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ivory-mute">Not in a group yet. <Link href="/groups" className="text-signal underline">Browse groups</Link></p>
              )}
            </Card>
            <Card>
              <p className="eyebrow mb-3">Recent activity</p>
              {recent.length ? (
                <ul className="grid gap-2 text-sm">
                  {recent.map((a) => (
                    <li key={a.id}>
                      {a.href ? <Link href={a.href} className="hover:text-signal">{a.summary}</Link> : a.summary}
                      <span className="ml-2 text-xs text-ivory-mute">{timeAgo(a.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ivory-mute">No activity yet.</p>
              )}
            </Card>
            </>)}
          </div>
        </div>
      </Section>
    </>
  );
}
