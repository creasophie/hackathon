import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader, Section } from "@/components/ui";
import { InviteForm } from "@/components/people/auth-forms";
import { requireUser, isSteward } from "@/lib/session";
import { invitationState, inviteeCounts, listInvitations, type InvitationState } from "@/lib/invitations";
import { formatDate } from "@/lib/utils";
import { revokeInvitationAction } from "../../actions";

export const metadata: Metadata = { title: "Invite people" };

const TONE: Record<InvitationState, "lime" | "muted" | "danger" | "signal"> = { open: "signal", used: "lime", expired: "muted", revoked: "danger" };

export default async function InvitePage() {
  const me = await requireUser("/people/invite");
  if (!isSteward(me)) {
    return (
      <>
        <PageHeader eyebrow="Invitations" title="Invite someone" lede="Invitations are sent by the organisers for now." />
        <Section>
          <EmptyState
            title="Know someone who should be here?"
            body="Tell one of the organisers, or mention them in a comment on a theme. Whether members can invite directly is still an open question."
            action={<Link href="/people" className="text-signal underline">Back to the community</Link>}
          />
        </Section>
      </>
    );
  }
  const [rows, counts] = await Promise.all([listInvitations(), inviteeCounts()]);

  return (
    <>
      <PageHeader
        eyebrow="Invitations · organisers"
        title="Invite people"
        lede="The platform grows through personal invitations. Invite hackers, but also people who simply know something valuable: they can share a theme without joining the day."
      />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <Card>
            <InviteForm />
          </Card>
          <div className="grid content-start gap-3">
            <p className="eyebrow">{rows.length} invitations · {[...counts.values()].reduce((a, b) => a + b, 0)} people joined through one</p>
            {rows.length === 0 ? <EmptyState title="No invitations yet" body="Create the first one on the left." /> : null}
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
    </>
  );
}
