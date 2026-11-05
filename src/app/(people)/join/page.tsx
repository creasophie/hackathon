import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { JoinForm } from "@/components/people/auth-forms";
import { getCurrentUser } from "@/lib/session";
import { pickArtwork } from "@/content/artworks";
import { safeNext } from "@/lib/people";

export const metadata: Metadata = { title: "Join" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = safeNext(next, "");
  if (await getCurrentUser()) redirect(safe || "/me");
  return (
    <>
      <PageHeader
        eyebrow="Participation"
        title="Join World Peace Goes Public"
        lede="Participants, experts, speakers, organisers, partners, artists, volunteers: everyone builds this together. Tell us how you want to take part."
        art={pickArtwork("join", "collective")?.src}
      />
      <div className="wrap max-w-3xl py-12">
        <JoinForm next={safe} />
      </div>
    </>
  );
}
