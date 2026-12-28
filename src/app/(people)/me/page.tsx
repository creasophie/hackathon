import type { Metadata } from "next";
import { emailEnabled } from "@/lib/email";
import Link from "next/link";
import { Avatar, Badge, Card, EmptyState, LinkButton, Section, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/ui/form";
import { ProfileForm, ResendVerification } from "@/components/people/auth-forms";
import { requireUser } from "@/lib/session";
import { normalizeDisciplines } from "@/lib/taxonomy";
import { groupsForUser, proposalsByUser, tasksForUser } from "@/lib/people";
import { formatDate, humanize } from "@/lib/utils";
import { invitesLeft } from "@/lib/invitations";
import { clearLegacyProfileAction, logoutAction, setAttendingAction } from "../actions";

export const metadata: Metadata = { title: "My profile" };

const NEXT_STEPS = [
  { href: "/themes#suggest", label: "Share a theme or problem", body: "One or two sentences about what we should work on." },
  { href: "/people", label: "See who is here", body: "The community map: who knows what." },
  { href: "/programme", label: "How the day works", body: "Collect, experiment, realise." },
  { href: "/experts", label: "Meet the experts", body: "Or add yourself as one." },
  { href: "/funding#contribute", label: "Offer support", body: "Time, a space, a network, funding." },
];

export default async function MePage({ searchParams }: { searchParams: Promise<{ welcome?: string; reset?: string }> }) {
  const me = await requireUser("/me");
  const { welcome, reset } = await searchParams;
  const legacy = Boolean(me.headline || me.bio || me.location || me.motivation || me.availability || me.skills.length || me.interests.length);
  const [myGroups, myTasks, myProposals, left] = await Promise.all([groupsForUser(me.id), tasksForUser(me.id), proposalsByUser(me.id), invitesLeft(me)]);

  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex flex-wrap items-center gap-5 pt-28 pb-10 sm:pt-36">
          <Avatar seed={me.avatarSeed} name={me.name} size={84} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-2">My profile · {me.platformRole}</p>
            <h1 className="display text-[clamp(2.4rem,6vw,4.5rem)]">{me.name}</h1>
            {me.organisation ? <p className="mt-1 text-ivory-dim">{me.organisation}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {left === null ? <LinkButton href="/people/invite" size="sm">Invite people</LinkButton> : null}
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

      <Section eyebrow="Friday 22 January" title="Are you taking part?">
        <p className="mb-4 max-w-xl text-ivory-dim">
          {me.attendingHackathon === "maybe"
            ? "You said maybe. Please choose yes or no by 15 January."
            : me.attendingHackathon === "yes"
            ? "You are coming. Plans changed? Update it here."
            : me.attendingHackathon === "no"
            ? "You are not coming this time. Changed your mind? Update it here."
            : "Let us know whether you are coming. Please answer by 15 January."}
        </p>
        <form action={setAttendingAction} className="flex flex-wrap gap-3">
          {([["yes", "Yes, I'm coming"], ["no", "No, not this time"], ["maybe", "Maybe"]] as const).map(([v, l]) => (
            <button key={v} type="submit" name="attending" value={v} className={`rounded-full border px-5 py-3 text-sm ${me.attendingHackathon === v ? "border-[var(--signal)] text-[var(--signal)]" : "border-[#0e123033]"}`}>
              {l}
            </button>
          ))}
        </form>
      </Section>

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
        <div className="grid max-w-3xl gap-8">
          <ProfileForm
            name={me.name}
            d={{
              organisation: me.organisation,
              participationRoles: me.participationRoles,
              disciplines: normalizeDisciplines(me.disciplines),
              offer: me.offer,
              isPublic: me.isPublic,
              showName: me.showName,
              creditIdeas: me.creditIdeas,
            }}
          />
          {legacy ? (
            <Card className="grid gap-3">
              <p className="eyebrow">Older profile details</p>
              <p className="text-sm text-ivory-dim">
                The first version of this form also asked for a headline, bio, location, skills, interests, motivation and availability. We no longer ask for these.
                {me.bio ? " Your bio is still shown on your profile." : ""}
              </p>
              <form action={clearLegacyProfileAction}>
                <SubmitButton size="sm" variant="secondary" pendingLabel="Removing…">Remove these older details</SubmitButton>
              </form>
            </Card>
          ) : null}
        </div>
      </Section>
    </>
  );
}
