import type { Metadata } from "next";
import Link from "next/link";
import { AlignFigures } from "@/components/people/align-figures";
import { Badge, Card, EmptyState, PageHeader, Section } from "@/components/ui";
import { InviteForm } from "@/components/people/auth-forms";
import { requireUser, isSteward } from "@/lib/session";
import { MEMBERS_CAN_INVITE, MEMBER_INVITE_QUOTA, invitationState, inviteeCounts, invitesLeft, listInvitations, type InvitationState } from "@/lib/invitations";
import { formatDate } from "@/lib/utils";
import { revokeInvitationAction } from "../../actions";

export const metadata: Metadata = { title: "Invite people" };

const TONE: Record<InvitationState, "lime" | "muted" | "danger" | "signal"> = { open: "signal", used: "lime", expired: "muted", revoked: "danger" };

export default async function InvitePage() {
  const me = await requireUser("/people/invite");
  const steward = isSteward(me);
  const canInvite = steward || MEMBERS_CAN_INVITE;
  const [rows, counts, left] = await Promise.all([listInvitations(steward ? undefined : me.id), inviteeCounts(), invitesLeft(me)]);

  return (
    <>
      <AlignFigures />
      <PageHeader
        sketch="duo"
        sketchWidth={220}
        sketchPhoneWidth={260}
        sketchClassName="sk-fly right-[10.5%]! top-[34%]!"
        eyebrow={steward ? "Invitations · core group" : "Invitations"}
        title="Invite people"
        lede={
          !canInvite
            ? "For now, the core group invites people. Know someone who should be here? Tell one of them, or send them to the join page."
            : steward
            ? "The platform grows through personal invitations. Invite hackers, but also people who simply know something valuable: they can share a theme without joining the day."
            : `The platform grows through personal invitations: people invite people. You can invite ${MEMBER_INVITE_QUOTA} people yourself. They do not have to join the day; sharing a theme or a real problem is just as welcome.`
        }
      />
      {canInvite ? (
      <Section>
        {steward ? (
          <p className="mono-label mb-6">
            <Link href="/people/requests" className="underline hover:text-signal">Requests to join →</Link>
          </p>
        ) : null}
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <Card>
            <InviteForm steward={steward} left={left} quota={MEMBER_INVITE_QUOTA} />
          </Card>
          <div className="grid content-start gap-3">
            <p className="eyebrow">
              {steward
                ? `${rows.length} invitations · ${[...counts.values()].reduce((a, b) => a + b, 0)} people joined through one`
                : `Your invitations · ${counts.get(me.id) ?? 0} joined`}
            </p>
            {rows.length === 0 ? <EmptyState title="No invitations yet" body="Create the first one here." /> : null}
            {rows.map(({ invitation: i, inviterName }) => {
              const st = invitationState(i);
              return (
                <Card key={i.id} className="grid gap-1.5 p-4 sm:p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONE[st]}>{st}</Badge>
                    <span className="font-medium">{i.name ?? i.email ?? "Open link"}</span>
                    {i.name && i.email ? <span className="text-sm text-ivory-mute">{i.email}</span> : null}
                  </div>
                  <p className="text-xs text-ivory-mute">
                    {i.uses}/{i.maxUses} used · by {inviterName ?? "someone"} on {formatDate(i.createdAt)} · {st === "expired" ? "expired" : "valid until"} {formatDate(i.expiresAt)}
                    {i.roles.length ? ` · suggested: ${i.roles.join(", ")}` : ""}
                  </p>
                  {st === "open" ? (
                    <form action={revokeInvitationAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <button type="submit" className="text-xs text-ivory-mute underline hover:text-danger">Revoke</button>
                    </form>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </div>
      </Section>
      ) : null}
    </>
  );
}
