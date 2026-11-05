import type { Metadata } from "next";
import { Card, PageHeader, Section } from "@/components/ui";
import { ProposalForm } from "@/components/decide/forms";
import { PROPOSAL_CATEGORIES } from "@/db/schema/decide";
import { getKeyDecisions } from "@/lib/key-decisions";
import { getIdea } from "@/lib/decide";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New proposal" };

export default async function NewProposalPage({ searchParams }: { searchParams: Promise<{ fromIdea?: string; resolvesKey?: string }> }) {
  const sp = await searchParams;
  await requireUser(`/decide/proposals/new${sp.fromIdea ? `?fromIdea=${sp.fromIdea}` : ""}`);
  const kds = await getKeyDecisions();
  const uuidRe = /^[0-9a-f-]{36}$/i;
  const idea = sp.fromIdea && uuidRe.test(sp.fromIdea) ? await getIdea(sp.fromIdea) : null;
  const resolvesKey = kds.some((k) => k.key === sp.resolvesKey) ? sp.resolvesKey : undefined;
  return (
    <>
      <PageHeader eyebrow="Decide · New proposal" title="Put a proposal on the table" lede="Be concrete. If it settles one of the open questions, link it — acceptance updates the board." />
      <Section>
        <Card className="mx-auto max-w-3xl">
          <ProposalForm
            categories={PROPOSAL_CATEGORIES}
            keyDecisions={kds.map((k) => ({ key: k.key, label: k.label }))}
            defaults={{
              title: idea?.title,
              body: idea?.body ?? undefined,
              fromIdea: idea?.id,
              resolvesKey,
              category: resolvesKey && (PROPOSAL_CATEGORIES as readonly string[]).includes(resolvesKey) ? resolvesKey : undefined,
            }}
          />
        </Card>
      </Section>
    </>
  );
}
