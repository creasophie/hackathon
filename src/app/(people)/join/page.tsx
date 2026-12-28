import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { joinRequests, users } from "@/db/schema";
import { PageHeader } from "@/components/ui";
import { AlignDove } from "@/components/people/align-dove";
import { InvitedStart, JoinForm, RequestForm } from "@/components/people/auth-forms";
import { getCurrentUser } from "@/lib/session";
import { findOpenInvitation } from "@/lib/invitations";
import { normalizeDisciplines } from "@/lib/taxonomy";
import { safeNext } from "@/lib/people";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Join" };

function Way({ href, n, label, title, text, active }: { href: string; n: string; label: string; title: string; text: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("block border-2 border-ivory p-5 transition-colors hover:border-signal", active && "bg-ivory text-ink hover:border-ivory")}
    >
      <span className="mono-label flex justify-between">
        <span>{n}</span>
        <span>{label}</span>
      </span>
      <span className="display mt-3 block text-[clamp(1.6rem,3.2vw,3rem)]">{title}</span>
      <span className="mt-2 block max-w-[30em]">{text}</span>
    </Link>
  );
}

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string; mode?: string }> }) {
  const { next, invite: token, mode } = await searchParams;
  const safe = safeNext(next, "");
  if (await getCurrentUser()) redirect(safe || "/me");

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const bootstrap = n === 0;
  const invite = token ? await findOpenInvitation(token) : null;

  // The invitation's email may match a request the person made earlier: reuse what they told us.
  let request: NonNullable<Parameters<typeof JoinForm>[0]["invite"]>["request"] = null;
  if (invite?.invitation.email) {
    const [r] = await db
      .select()
      .from(joinRequests)
      .where(and(eq(joinRequests.email, invite.invitation.email), eq(joinRequests.status, "approved")))
      .orderBy(desc(joinRequests.createdAt))
      .limit(1);
    if (r) request = { about: r.about, disciplines: normalizeDisciplines(r.disciplines), extra: r.extra, showName: r.showName, creditIdeas: r.creditIdeas };
  }

  const registering = bootstrap || !!invite;
  const way = registering ? "invited" : mode === "request" ? "request" : mode === "invited" || token ? "invited" : null;

  return (
    <>
      <PageHeader
        eyebrow={invite ? `Invited by ${invite.inviterName ?? "the organisers"}` : bootstrap ? "First account" : "Join"}
        title={invite?.invitation.name ? `Welcome, ${invite.invitation.name.split(" ")[0]}` : registering ? "Join World Peace Goes Public" : "Two ways in"}
        lede={
          registering ? (
            <>
              {invite?.invitation.note ? <span className="mb-3 block italic">“{invite.invitation.note}”</span> : null}
              Hack along on the day, or simply share what you know.
            </>
          ) : token ? (
            "This invitation is no longer valid. The link may have expired, been used already, or been withdrawn. Ask the person who invited you for a new one, or ask to join below."
          ) : (
            "Already invited? Use the link in your email. Not yet? Tell us who you are and what you bring."
          )
        }
        sketch="t_dove"
        sketchWidth={280}
        sketchPhoneWidth={230}
        sketchClassName="sk-fly right-[1.15%]! top-[42.9%]!"
      />
      {registering ? <AlignDove /> : null}
      <div className="wrap py-12">
        {!registering ? (
          <div className="mb-12 grid gap-4 sm:grid-cols-2">
            <Way href="/join?mode=invited" n="01" label="By invitation" title="I was invited" text="Use the link in your invitation email. You become a member straight away." active={way === "invited"} />
            <Way href="/join?mode=request" n="02" label="By request" title="Ask to join" text="Not invited yet? Tell us who you are. A steward reads every request and comes back to you by email." active={way === "request"} />
          </div>
        ) : null}
        <div className={registering ? "" : "max-w-3xl"}>
          {registering ? (
            <>
              {bootstrap && !invite ? <p className="mb-6 text-ivory-dim">Nobody has joined yet: this first account becomes the administrator and can invite others.</p> : null}
              <JoinForm
                next={safe}
                invite={invite ? { token: token!, name: invite.invitation.name, email: invite.invitation.email, roles: invite.invitation.roles, request } : undefined}
              />
            </>
          ) : way === "request" ? (
            <RequestForm />
          ) : way === "invited" ? (
            <InvitedStart />
          ) : (
            <p className="text-ivory-dim">Choose how you want to join. You do not need to join the hackathon to contribute: invited members can share a theme or a real problem in a sentence or two.</p>
          )}
        </div>
        <p className="mono-label mt-12">
          Already a member? <Link href="/login" className="underline hover:text-signal">Log in</Link>
        </p>
      </div>
    </>
  );
}
