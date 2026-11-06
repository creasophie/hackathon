import type { Metadata } from "next";
import { emailEnabled } from "@/lib/email";
import Link from "next/link";
import { Avatar, Badge, Card, EmptyState, LinkButton, Section, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/ui/form";
import { ProfileForm, ResendVerification } from "@/components/people/auth-forms";
import { requireUser } from "@/lib/session";
import { groupsForUser, proposalsByUser, tasksForUser } from "@/lib/people";
import { formatDate, humanize } from "@/lib/utils";
import { logoutAction } from "../actions";

export const metadata: Metadata = { title: "My profile" };

const NEXT_STEPS = [
  { href: "/organise", label: "Pick up organising work", body: "Workstreams, tasks and milestones that need hands." },
  { href: "/decide", label: "Shape the key decisions", body: "Date, venue, format: nothing is fixed until we decide." },
  { href: "/programme/challenges", label: "Explore the challenges", body: "Find a problem worth a weekend." },
  { href: "/groups", label: "Join a group or team", body: "Working groups and hackathon teams." },
  { href: "/resources/contribute", label: "Offer a resource", body: "Expertise, space, funding, equipment." },
];

export default async function MePage({ searchParams }: { searchParams: Promise<{ welcome?: string; reset?: string }> }) {
  const me = await requireUser("/me");
  const { welcome, reset } = await searchParams;
  const [myGroups, myTasks, myProposals] = await Promise.all([groupsForUser(me.id), tasksForUser(me.id), proposalsByUser(me.id)]);

  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-5 pt-28 pb-10 sm:pt-36">
          <Avatar seed={me.avatarSeed} name={me.name} size={84} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">My profile · {me.platformRole}</p>
            <h1 className="display text-[clamp(2.4rem,6vw,4.5rem)]">{me.name}</h1>
            {me.headline ? <p className="mt-1 text-ivory-dim">{me.headline}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton href={`/people/${me.handle}`} variant="secondary" size="sm">View public profile</LinkButton>
            <form action={logoutAction}>
              <SubmitButton variant="ghost" size="sm" pendingLabel="Signing out…">Sign out</SubmitButton>
            </form>
          </div>
        </div>
      </header>

      {reset ? (
        <div className="wrap pt-6">
          <p role="status" className="rounded-[var(--radius-sm)] bg-lime/10 px-4 py-3 text-sm text-lime ring-1 ring-inset ring-lime/30">Your password has been changed.</p>
        </div>
      ) : null}
      {!me.emailVerifiedAt && emailEnabled() ? (
        <div className="wrap pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-sm)] bg-signal/10 px-4 py-3 ring-1 ring-inset ring-signal/30">
            <p className="text-sm text-ivory">Confirm your email: we sent a link to <strong>{me.email}</strong>.</p>
            <ResendVerification />
          </div>
        </div>
      ) : null}

      {welcome ? (
        <Section eyebrow="Welcome aboard" title="You're in. Here's where to start.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {NEXT_STEPS.map((s) => (
              <Link key={s.href} href={s.href} className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-signal/40 transition hover:ring-signal">
                <p className="font-medium text-signal">{s.label} →</p>
                <p className="mt-1 text-sm text-ivory-dim">{s.body}</p>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      <Section eyebrow="Involvement" title="What I'm part of">
        <div className="grid gap-4 lg:grid-cols-3">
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
              <EmptyState title="No groups yet" action={<LinkButton href="/groups" size="sm">Find a group</LinkButton>} className="py-6" />
            )}
          </Card>
          <Card>
            <p className="eyebrow mb-3">Tasks assigned to me</p>
            {myTasks.length ? (
              <ul className="grid gap-2">
                {myTasks.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2">
                    <span>{t.title}{t.dueDate ? <span className="ml-2 text-xs text-ivory-mute">due {formatDate(t.dueDate)}</span> : null}</span>
                    <StatusBadge status={t.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No tasks yet" action={<LinkButton href="/organise" size="sm">Claim a task</LinkButton>} className="py-6" />
            )}
          </Card>
          <Card>
            <p className="eyebrow mb-3">My proposals</p>
            {myProposals.length ? (
              <ul className="grid gap-2">
                {myProposals.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <Link href={`/decide/proposals/${p.number}`} className="hover:text-signal">#{p.number} {p.title}</Link>
                    <StatusBadge status={p.status} label={humanize(p.status)} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No proposals yet" action={<LinkButton href="/decide" size="sm">Make a proposal</LinkButton>} className="py-6" />
            )}
          </Card>
        </div>
      </Section>

      <Section eyebrow="Edit" title="My profile" id="edit">
        <div className="max-w-3xl">
          <ProfileForm
            name={me.name}
            d={{
              headline: me.headline,
              bio: me.bio,
              location: me.location,
              organisation: me.organisation,
              participationRoles: me.participationRoles,
              disciplines: me.disciplines,
              skills: me.skills,
              interests: me.interests,
              offer: me.offer,
              motivation: me.motivation,
              availability: me.availability,
              lookingForTeam: me.lookingForTeam,
              isPublic: me.isPublic,
            }}
          />
        </div>
      </Section>
    </>
  );
}
