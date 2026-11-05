import type { Metadata } from "next";
import { CardLink, EmptyState, LinkButton, PageHeader, Section, StatusBadge, Tabs } from "@/components/ui";
import { DecideTabs } from "@/components/decide/bits";
import { listProposals } from "@/lib/decide";
import type { ProposalStatus } from "@/db/schema/decide";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Proposals" };

const STATUSES: ProposalStatus[] = ["discussion", "voting", "accepted", "rejected", "withdrawn"];

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as ProposalStatus) ? (sp.status as ProposalStatus) : null;
  const [rows, all] = await Promise.all([listProposals(status), listProposals()]);
  const count = (s: string) => all.filter((r) => r.p.status === s).length;
  return (
    <>
      <PageHeader
        eyebrow="Decide · Proposals"
        title="Proposals"
        lede="Concrete changes the community can support, question or object to."
        actions={<LinkButton href="/decide/proposals/new">Make a proposal</LinkButton>}
      />
      <DecideTabs active="/decide/proposals" />
      <Section>
        <div className="mb-6">
          <Tabs
            active={status ? `/decide/proposals?status=${status}` : "/decide/proposals"}
            items={[
              { href: "/decide/proposals", label: "All", count: all.length },
              ...STATUSES.map((s) => ({ href: `/decide/proposals?status=${s}`, label: s, count: count(s) })),
            ]}
          />
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Nothing here yet" body="No proposals with this status." action={<LinkButton href="/decide/proposals/new">Make a proposal</LinkButton>} />
        ) : (
          <div className="grid gap-3">
            {rows.map((r) => (
              <CardLink key={r.p.id} href={`/decide/proposals/${r.p.number}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ivory-mute">
                    #{r.p.number} · {r.p.category} · {r.p.decisionMethod} · {r.authorName ?? "—"} · {timeAgo(r.p.createdAt)}
                  </span>
                  <StatusBadge status={r.p.status} />
                </div>
                <h3 className="mt-2 text-lg font-medium">{r.p.title}</h3>
                <p className="mt-1 text-sm text-ivory-dim">{r.p.summary}</p>
                {r.p.resolvesKey ? <p className="mt-2 font-mono text-xs text-violet">resolves: {r.p.resolvesKey}</p> : null}
              </CardLink>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
