import Link from "next/link";
import type { Metadata } from "next";
import { Card, EmptyState, PageHeader, Section, StatusBadge, Badge } from "@/components/ui";
import { DecideTabs } from "@/components/decide/bits";
import { IdeaForm } from "@/components/decide/forms";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { setIdeaStatus } from "@/app/decide/actions";
import { listIdeas } from "@/lib/decide";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Idea inbox" };

const STEWARD_ACTIONS = [
  { status: "shortlisted", label: "Shortlist" },
  { status: "adopted", label: "Adopt" },
  { status: "parked", label: "Park" },
];

export default async function IdeasPage() {
  const user = await getCurrentUser();
  const steward = isSteward(user);
  const rows = await listIdeas();
  const { counts, mine } = await getUpvotes("idea", rows.map((r) => r.i.id), user?.id);
  const sorted = [...rows].sort((a, b) => (counts.get(b.i.id) ?? 0) - (counts.get(a.i.id) ?? 0) || +b.i.createdAt - +a.i.createdAt);
  return (
    <>
      <PageHeader eyebrow="Decide · Ideas" title="Idea inbox" lede="Low threshold: drop an idea, upvote what resonates. Strong ideas become formal proposals." />
      <DecideTabs active="/decide/ideas" />
      <Section className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="order-2 lg:order-1">
          {sorted.length === 0 ? (
            <EmptyState title="No ideas yet" body="Yours could be the first." />
          ) : (
            <ul className="grid gap-3">
              {sorted.map(({ i, authorName }) => (
                <li key={i.id}>
                  <Card className="flex gap-4">
                    <UpvoteButton targetType="idea" targetId={i.id} count={counts.get(i.id) ?? 0} upvoted={mine.has(i.id)} signedIn={!!user} path="/decide/ideas" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{i.title}</h3>
                        <StatusBadge status={i.status} />
                        <Badge tone="muted">#{i.tag}</Badge>
                      </div>
                      {i.body ? <p className="mt-1 text-sm text-ivory-dim">{i.body}</p> : null}
                      <p className="mt-2 font-mono text-xs text-ivory-mute">{authorName ?? "anonymous"} · {timeAgo(i.createdAt)}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                        {i.proposalId ? (
                          <span className="text-lime">Promoted to a proposal</span>
                        ) : user ? (
                          <Link href={`/decide/proposals/new?fromIdea=${i.id}`} className="text-signal hover:underline">Promote to proposal →</Link>
                        ) : null}
                        {steward
                          ? STEWARD_ACTIONS.filter((a) => a.status !== i.status).map((a) => (
                              <form key={a.status} action={setIdeaStatus}>
                                <input type="hidden" name="ideaId" value={i.id} />
                                <input type="hidden" name="status" value={a.status} />
                                <button type="submit" className="font-mono text-xs text-ivory-mute underline hover:text-ivory">{a.label}</button>
                              </form>
                            ))
                          : null}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside className="order-1 lg:order-2">
          <Card>
            <p className="eyebrow mb-3">Share an idea</p>
            {user ? <IdeaForm /> : <p className="text-sm text-ivory-dim"><Link href="/login?next=/decide/ideas" className="text-signal underline">Sign in</Link> to share an idea.</p>}
          </Card>
        </aside>
      </Section>
    </>
  );
}
