import Link from "next/link";
import { LiveRefresh } from "@/components/engagement/live-refresh";
import type { Metadata } from "next";
import { Card, CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { DecideTabs, PollCard } from "@/components/decide/bits";
import { KeyDecisionForm } from "@/components/decide/forms";
import { getKeyDecisions } from "@/lib/key-decisions";
import { getPolls, listIdeas, listProposals } from "@/lib/decide";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { pickArtwork } from "@/content/artworks";

export const metadata: Metadata = { title: "Decide together" };

export default async function DecidePage() {
  const user = await getCurrentUser();
  const steward = isSteward(user);
  const [kds, props, ideaRows, openPolls] = await Promise.all([
    getKeyDecisions(),
    listProposals(),
    listIdeas(),
    getPolls({ standalone: true, openOnly: true, viewerId: user?.id }),
  ]);
  const active = props.filter((r) => r.p.status === "discussion" || r.p.status === "voting");
  const { counts } = await getUpvotes("idea", ideaRows.map((r) => r.i.id));
  const topIdeas = [...ideaRows].sort((a, b) => (counts.get(b.i.id) ?? 0) - (counts.get(a.i.id) ?? 0)).slice(0, 5);
  const byKey = (key: string) => props.filter((r) => r.p.resolvesKey === key);

  return (
    <>
      <LiveRefresh />
      <PageHeader
        eyebrow="Decide"
        title="Nothing is settled until we settle it together."
        lede="Date, venue, format and more are open questions. Propose, take a position, vote — every decision is visible and traceable."
        art={pickArtwork("decide", "collective")?.src}
        actions={
          <>
            <LinkButton href="/decide/proposals/new">Make a proposal</LinkButton>
            <LinkButton href="/decide/ideas" variant="secondary">
              Share an idea
            </LinkButton>
          </>
        }
      />
      <DecideTabs active="/decide" />

      <Section eyebrow="The board" title="Open questions">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kds.map((k) => {
            const linked = byKey(k.key);
            return (
              <Card key={k.key} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="eyebrow">{k.label}</p>
                  <StatusBadge status={k.status} />
                </div>
                <p className="text-sm text-ivory-dim">{k.question}</p>
                <p className={k.status === "decided" ? "text-lime" : "text-ivory"}>{k.value}</p>
                {k.decidedAt ? <p className="font-mono text-xs text-ivory-mute">Decided {formatDate(k.decidedAt)}</p> : null}
                {linked.length ? (
                  <ul className="grid gap-1 text-sm">
                    {linked.map((r) => (
                      <li key={r.p.id}>
                        <Link href={`/decide/proposals/${r.p.number}`} className="text-signal hover:underline">
                          #{r.p.number} {r.p.title}
                        </Link>{" "}
                        <span className="font-mono text-xs text-ivory-mute">{r.p.status}</span>
                      </li>
                    ))}
                  </ul>
                ) : k.status !== "decided" ? (
                  <Link href={`/decide/proposals/new?resolvesKey=${k.key}`} className="text-sm text-signal hover:underline">
                    Propose an answer →
                  </Link>
                ) : null}
                {steward ? <KeyDecisionForm k={k.key} value={k.value} status={k.status} /> : null}
              </Card>
            );
          })}
        </div>
      </Section>

      <Section eyebrow="In motion" title="Active proposals" actions={<LinkButton href="/decide/proposals" variant="ghost" size="sm">All proposals</LinkButton>}>
        {active.length === 0 ? (
          <EmptyState title="No active proposals" body="Be the first to put a concrete proposal on the table." action={<LinkButton href="/decide/proposals/new">Make a proposal</LinkButton>} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((r) => (
              <CardLink key={r.p.id} href={`/decide/proposals/${r.p.number}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ivory-mute">#{r.p.number} · {r.p.category} · {r.p.decisionMethod}</span>
                  <StatusBadge status={r.p.status} />
                </div>
                <h3 className="mt-2 text-lg font-medium">{r.p.title}</h3>
                <p className="mt-1 text-sm text-ivory-dim">{r.p.summary}</p>
              </CardLink>
            ))}
          </div>
        )}
      </Section>

      <div className="wrap grid gap-10 pb-16 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-3xl">Top ideas</h2>
            <Link href="/decide/ideas" className="text-sm text-signal hover:underline">Idea inbox →</Link>
          </div>
          {topIdeas.length === 0 ? (
            <EmptyState title="The inbox is empty" action={<LinkButton href="/decide/ideas">Share an idea</LinkButton>} />
          ) : (
            <ol className="grid gap-2">
              {topIdeas.map((r) => (
                <li key={r.i.id} className="flex items-center gap-3 rounded-[var(--radius-sm)] bg-ink-1 px-4 py-3 ring-1 ring-inset ring-line">
                  <span className="font-mono text-sm text-signal tabular-nums">▲ {counts.get(r.i.id) ?? 0}</span>
                  <span className="flex-1">{r.i.title}</span>
                  <StatusBadge status={r.i.status} />
                </li>
              ))}
            </ol>
          )}
        </div>
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-3xl">Open polls</h2>
            <Link href="/decide/polls" className="text-sm text-signal hover:underline">All polls →</Link>
          </div>
          {openPolls.length === 0 ? (
            <EmptyState title="No open polls" action={<LinkButton href="/decide/polls">Start a poll</LinkButton>} />
          ) : (
            <div className="grid gap-4">
              {openPolls.slice(0, 2).map((r) => (
                <PollCard key={r.poll.id} r={r} signedIn={!!user} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
