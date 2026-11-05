import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, EmptyState, LinkButton, Section } from "@/components/ui";
import { activityForUser, getPersonByHandle, groupsForUser } from "@/lib/people";
import { getCurrentUser } from "@/lib/session";
import { setPlatformRoleAction } from "../../actions";
import { formatDate, timeAgo } from "@/lib/utils";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPersonByHandle((await params).handle);
  return { title: p?.isPublic ? p.name : "Profile" };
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
  const [myGroups, recent] = await Promise.all([groupsForUser(p.id), activityForUser(p.id)]);

  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-6 pt-28 pb-10 sm:pt-36">
          <Avatar seed={p.avatarSeed} name={p.name} size={104} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">Member since {formatDate(p.createdAt)}{!p.isPublic ? " · hidden from directory" : ""}</p>
            <h1 className="display text-[clamp(2.4rem,6vw,4.5rem)]">{p.name}</h1>
            {p.headline ? <p className="mt-1 text-lg text-ivory-dim">{p.headline}</p> : null}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.participationRoles.map((r) => <Badge key={r} tone="signal">{r}</Badge>)}
              {p.lookingForTeam ? <Badge tone="lime">looking for team</Badge> : null}
              {p.platformRole !== "member" ? <Badge tone="violet">{p.platformRole}</Badge> : null}
            </div>
            {p.location || p.organisation ? (
              <p className="mt-3 font-mono text-xs uppercase tracking-wider text-ivory-mute">{[p.organisation, p.location].filter(Boolean).join(" — ")}</p>
            ) : null}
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
            {p.bio ? <Block label="About">{p.bio}</Block> : null}
            {p.offer ? <Block label="Can contribute">{p.offer}</Block> : null}
            {p.motivation ? <Block label="Why I'm here">{p.motivation}</Block> : null}
            {p.availability ? <Block label="Availability">{p.availability}</Block> : null}
            {p.disciplines.length ? (
              <div>
                <p className="eyebrow mb-2">Disciplines</p>
                <div className="flex flex-wrap gap-1.5">{p.disciplines.map((d) => <Link key={d} href={`/people?discipline=${encodeURIComponent(d)}`}><Badge tone="cyan">{d}</Badge></Link>)}</div>
              </div>
            ) : null}
            {p.skills.length || p.interests.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {p.skills.length ? <Block label="Skills">{p.skills.join(", ")}</Block> : null}
                {p.interests.length ? <Block label="Interests">{p.interests.join(", ")}</Block> : null}
              </div>
            ) : null}
            {!p.bio && !p.offer && !p.motivation && !p.skills.length ? (
              <EmptyState title="Profile still forming" body={isMe ? "Add what you offer and know so others can find you." : "This person hasn't filled in much yet."} action={isMe ? <LinkButton href="/me#edit">Complete profile</LinkButton> : undefined} />
            ) : null}
          </div>
          <div className="grid content-start gap-4">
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
          </div>
        </div>
      </Section>
    </>
  );
}
