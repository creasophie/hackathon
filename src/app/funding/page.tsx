import Link from "next/link";
import { Card, LinkButton, Progress, Section, Stat } from "@/components/ui";
import { ResourcesHeader } from "@/components/resources/resources-header";
import { EditableContent } from "@/components/content/editable-content";
import { budgetSummary, getBudgetLines, getContributions, getPartners } from "@/lib/resources";
import { euro } from "@/lib/utils";

export const metadata = { title: "Funding" };

const WAYS = [
  { k: "Time & expertise", body: "Mentor a group, give an opening talk, help organise." },
  { k: "A space or equipment", body: "Rooms, screens, laptops, catering." },
  { k: "A network", body: "Introductions to people who should be in the room." },
  { k: "Funding", body: "As a person or organisation. Pledges are an intention; we follow up personally." },
];

/** Being explored in conversations, not decided. Shown so the community can weigh in, never as if approved. */
const EXPLORING = [
  "A small personal contribution from every participant",
  "A shared community fund, in the spirit of a bread fund",
  "Blockchain-based participation and transparent accounting",
  "Prizes or rewards for promising results",
];

export default async function FundingPage() {
  const [lines, partners, contribs] = await Promise.all([getBudgetLines(), getPartners(), getContributions()]);
  const sum = budgetSummary(lines);
  const committed = partners.filter((p) => p.status === "committed");
  const openOffers = contribs.filter((c) => c.c.status === "offered" || c.c.status === "accepted").length;

  return (
    <main>
      <ResourcesHeader
        active="/funding"
        title="Funding peace, in the open"
        lede="Who pays, for what, and on which terms: all visible here. Funding approaches are still being explored together."
        actions={
          <>
            <LinkButton href="/funding/contribute">Offer support</LinkButton>
            <LinkButton href="/funding/partners" variant="secondary">Introduce a partner</LinkButton>
          </>
        }
      />

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
          <EditableContent contentKey="funding.approach" path="/funding" />
          <Card className="h-fit">
            <p className="eyebrow mb-1">Being explored · not decided</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {EXPLORING.map((e) => (
                <li key={e} className="flex gap-2"><span aria-hidden className="text-ivory-mute">○</span>{e}</li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-ivory-mute">
              Nothing here collects money. Ideas become real only through a <Link href="/decide" className="underline">decision</Link>.
            </p>
          </Card>
        </div>
      </Section>

      <Section eyebrow="Where we stand" title="The numbers">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <Card className="grid gap-3 p-6">
            <p className="eyebrow">Budget (draft)</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-ivory-mute">Planned costs</p>
                <p className="display text-2xl">{euro(sum.planned)}</p>
              </div>
              <div>
                <p className="text-xs text-ivory-mute">Committed income</p>
                <p className="display text-2xl text-lime">{euro(sum.committedIncome)}</p>
              </div>
              <div>
                <p className="text-xs text-ivory-mute">Still to find</p>
                <p className="display text-2xl">{euro(sum.gap)}</p>
              </div>
            </div>
            <Progress value={sum.coverage} color="var(--lime)" />
            <p className="text-xs text-ivory-mute">{Math.round(sum.coverage * 100)}% of planned costs covered by committed income.</p>
            <div>
              <LinkButton href="/funding/budget" variant="secondary" size="sm">Open the budget →</LinkButton>
            </div>
          </Card>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Stat label="Committed partners" value={committed.length} hint={committed.length ? committed.map((p) => p.name).join(", ") : `${partners.length} in conversation`} />
            <Stat label="Offers of support" value={openOffers} hint={<Link href="/funding/contribute" className="hover:text-signal">See and add offers →</Link>} />
          </div>
        </div>
      </Section>

      <Section id="contribute" eyebrow="Contribute" title="Ways to support">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map((w) => (
            <Link key={w.k} href="/funding/contribute" className="group rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line transition hover:ring-signal/40">
              <p className="font-medium group-hover:text-signal">{w.k} →</p>
              <p className="mt-1 text-sm text-ivory-dim">{w.body}</p>
            </Link>
          ))}
        </div>
      </Section>
    </main>
  );
}
