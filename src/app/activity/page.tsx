import type { Metadata } from "next";
import { LiveRefresh } from "@/components/engagement/live-refresh";
import { PageHeader, Section } from "@/components/ui/layout-bits";
import { ActivityList } from "@/components/home/activity-list";
import { LedgerChain } from "@/components/home/ledger-chain";
import { getRecentActivity } from "@/lib/art-pulse";
import { pickArtwork } from "@/content/artworks";

export const metadata: Metadata = { title: "Live activity" };
export const dynamic = "force-dynamic";

export default async function ActivityPage() {
  const rows = await getRecentActivity(100);
  const art = pickArtwork("activity", "network");
  return (
    <>
      <LiveRefresh />
      <PageHeader
        eyebrow="Live · the last 100 things that happened"
        title="The pulse of the initiative."
        lede="Every task claimed, proposal posted, vote cast and partner added leaves a trace here. This is the hackathon being organised, in real time."
        art={art?.src}
        artAlt={art ? `${art.title} by ${art.artist}` : ""}
      >
        {art ? <p className="mt-8 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ivory-mute">{art.artist} — {art.title}</p> : null}
      </PageHeader>
      <Section>
        <div className="mb-12">
          <LedgerChain />
        </div>
        <div className="mx-auto max-w-3xl">
          <ActivityList rows={rows} />
        </div>
      </Section>
    </>
  );
}
