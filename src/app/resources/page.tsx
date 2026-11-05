import Link from "next/link";
import { Badge, Card, LinkButton, Progress, Section, Stat, StatusBadge } from "@/components/ui";
import { ResourcesHeader } from "@/components/resources/resources-header";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { budgetSummary, getBounties, getBudgetLines, getContributions, getPartners, getVenues, PARTNER_STATUSES } from "@/lib/resources";
import { euro, humanize } from "@/lib/utils";

export const metadata = { title: "Venue, partners & funding" };

export default async function ResourcesPage() {
  const [kd, venues, lines, partners, bounties, contribs] = await Promise.all([
    getKeyDecisionMap(),
    getVenues(),
    getBudgetLines(),
    getPartners(),
    getBounties(),
    getContributions(),
  ]);
  const venueKd = kd.venue;
  const preferred = venues.find((v) => v.isPreferred) ?? venues[0];
  const sum = budgetSummary(lines);
  const openBounties = bounties.filter((b) => b.b.status === "open" || b.b.status === "funded");
  const openContribs = contribs.filter((c) => c.c.status === "offered" || c.c.status === "accepted");

  return (
    <main>
      <ResourcesHeader
        active="/resources"
        title="What it takes to make it real"
        lede="Venue, production, partners, budget and prizes — all in the open. Nothing here is confirmed until the community decides it."
        actions={
          <>
            <LinkButton href="/resources/contribute">Offer a contribution</LinkButton>
            <LinkButton href="/resources/partners" variant="secondary">
              Introduce a partner
            </LinkButton>
          </>
        }
      />

      <Section>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="grid gap-3 p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">Venue</p>
              {venueKd ? <StatusBadge status={venueKd.status} /> : <Badge tone="muted">Open</Badge>}
            </div>
            <p className="display text-3xl">{venueKd?.value ?? "Not decided yet"}</p>
            {preferred ? (
              <p className="text-sm text-ivory-dim">
                Preferred candidate: <span className="text-ivory">{preferred.name}</span>, {preferred.city} · <StatusBadge status={preferred.status} />
              </p>
            ) : null}
            <p className="text-sm text-ivory-mute">{venues.length} candidate venue{venues.length === 1 ? "" : "s"} under consideration.</p>
            <div>
              <LinkButton href="/resources/venue" variant="secondary" size="sm">
                Venue & production checklist →
              </LinkButton>
            </div>
          </Card>

          <Card className="grid gap-3 p-6">
            <p className="eyebrow">Budget (draft)</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-ivory-mute">Planned expenses</p>
                <p className="display text-2xl">{euro(sum.planned)}</p>
              </div>
              <div>
                <p className="text-xs text-ivory-mute">Committed income</p>
                <p className="display text-2xl text-lime">{euro(sum.committedIncome)}</p>
              </div>
              <div>
                <p className="text-xs text-ivory-mute">Funding gap</p>
                <p className="display text-2xl text-signal">{euro(sum.gap)}</p>
              </div>
            </div>
            <Progress value={sum.coverage} color="var(--lime)" />
            <p className="text-xs text-ivory-mute">{Math.round(sum.coverage * 100)}% of planned expenses covered by committed income.</p>
            <div>
              <LinkButton href="/resources/budget" variant="secondary" size="sm">
                Open the budget →
              </LinkButton>
            </div>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Stat label="Committed partners" value={partners.filter((p) => p.status === "committed").length} hint={`${partners.length} in the pipeline`} />
          <Stat label="Open bounties & prizes" value={openBounties.length} hint={`${bounties.length} proposed in total`} />
          <Stat label="Contributions offered" value={openContribs.length} hint={`${contribs.length} offers in total`} />
        </div>

        <Card className="mt-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow">Partner pipeline</p>
            <Link href="/resources/partners" className="text-sm text-signal hover:underline">
              See pipeline →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {PARTNER_STATUSES.map((s) => (
              <div key={s} className="rounded-[var(--radius-sm)] bg-ink-2 p-3 ring-1 ring-inset ring-line">
                <p className="font-mono text-xs text-ivory-mute">{humanize(s)}</p>
                <p className="display text-3xl">{partners.filter((p) => p.status === s).length}</p>
              </div>
            ))}
          </div>
        </Card>
      </Section>
    </main>
  );
}
