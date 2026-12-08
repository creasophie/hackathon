import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { Card, LinkButton, PageHeader } from "@/components/ui";
import { JoinForm } from "@/components/people/auth-forms";
import { getCurrentUser } from "@/lib/session";
import { findOpenInvitation } from "@/lib/invitations";
import { safeNext } from "@/lib/people";

export const metadata: Metadata = { title: "Join" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string; invite?: string }> }) {
  const { next, invite: token } = await searchParams;
  const safe = safeNext(next, "");
  if (await getCurrentUser()) redirect(safe || "/me");

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const bootstrap = n === 0;
  const invite = token ? await findOpenInvitation(token) : null;

  if (!bootstrap && !invite) {
    return (
      <>
        <PageHeader
          eyebrow="Invitation only, for now"
          title={token ? "This invitation is no longer valid" : "Join by invitation"}
          lede={
            token
              ? "The link may have expired, been used already, or been withdrawn. Ask the person who invited you for a new one."
              : "World Peace Goes Public starts with a circle of invited people who each invite others: hackers, experts, peace negotiators, financial professionals, artists. Know someone inside? Ask them for an invitation."
          }
        />
        <div className="wrap max-w-3xl py-12">
          <Card className="grid gap-3">
            <p>You don&apos;t need to join the hackathon to contribute. Invited members can share a theme or a real problem in a sentence or two.</p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/login">I already have an account</LinkButton>
              <LinkButton href="/vision" variant="secondary">Read the vision</LinkButton>
            </div>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={invite ? `Invited by ${invite.inviterName ?? "the organisers"}` : "First account"}
        title={invite?.invitation.name ? `Welcome, ${invite.invitation.name.split(" ")[0]}` : "Join World Peace Goes Public"}
        lede={
          <>
            {invite?.invitation.note ? <span className="mb-3 block italic">“{invite.invitation.note}”</span> : null}
            Five short questions. Hack along on the day, or simply share what you know.
          </>
        }
      />
      <div className="wrap max-w-3xl py-12">
        {bootstrap && !invite ? (
          <p className="mb-6 text-sm text-ivory-dim">Nobody has joined yet: this first account becomes the administrator and can invite others.</p>
        ) : null}
        <JoinForm
          next={safe}
          invite={invite ? { token: token!, name: invite.invitation.name, email: invite.invitation.email, roles: invite.invitation.roles } : undefined}
        />
        <p className="mt-8 text-xs text-ivory-mute">
          By joining you appear on the <Link href="/people" className="underline">community map</Link> unless you untick it. You can edit or hide your profile at any time.
        </p>
      </div>
    </>
  );
}
