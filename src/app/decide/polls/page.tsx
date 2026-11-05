import Link from "next/link";
import type { Metadata } from "next";
import { Card, EmptyState, PageHeader, Section } from "@/components/ui";
import { DecideTabs, PollCard } from "@/components/decide/bits";
import { PollCreateForm } from "@/components/decide/forms";
import { getPolls } from "@/lib/decide";
import { getCurrentUser, isSteward } from "@/lib/session";

export const metadata: Metadata = { title: "Polls" };

export default async function PollsPage() {
  const user = await getCurrentUser();
  const steward = isSteward(user);
  const rows = await getPolls({ standalone: true, viewerId: user?.id });
  return (
    <>
      <PageHeader eyebrow="Decide · Polls" title="Polls" lede="Quick temperature checks: single, multiple or ranked choice. Ranked polls use a Borda count." />
      <DecideTabs active="/decide/polls" />
      <Section className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="order-2 grid content-start gap-4 lg:order-1">
          {rows.length === 0 ? (
            <EmptyState title="No polls yet" body="Ask the community a question." />
          ) : (
            rows.map((r) => <PollCard key={r.poll.id} r={r} signedIn={!!user} canManage={steward || r.poll.createdById === user?.id} />)
          )}
        </div>
        <aside className="order-1 lg:order-2">
          <Card>
            <p className="eyebrow mb-3">New poll</p>
            {user ? <PollCreateForm /> : <p className="text-sm text-ivory-dim"><Link href="/login?next=/decide/polls" className="text-signal underline">Sign in</Link> to create a poll.</p>}
          </Card>
        </aside>
      </Section>
    </>
  );
}
