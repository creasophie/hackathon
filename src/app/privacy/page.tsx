import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { PRIVACY_SECTIONS, privacyFacts } from "@/content/privacy";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Privacy"
        title="Privacy"
        lede="The short version: your expertise is shared, your name only if you choose, your ideas serve the hackathon, and nothing is sold."
      />
      <div className="wrap max-w-4xl py-12">
        {[
          ...PRIVACY_SECTIONS,
          { title: "How long we keep it", body: privacyFacts.retention },
          { title: "Who is responsible", body: `${privacyFacts.organisation}. Contact: ${privacyFacts.contact}.` },
        ].map((s) => (
          <section key={s.title} className="grid gap-2 border-t-2 border-ivory py-6 sm:grid-cols-[1fr_2fr] sm:gap-10">
            <h2 className="display text-[clamp(1.3rem,2.2vw,2rem)]">{s.title}</h2>
            <p className="max-w-[40em] text-lg leading-snug">{s.body}</p>
          </section>
        ))}
        <p className="mono-label border-t-2 border-ivory pt-4 opacity-70">Draft text. To be checked before use.</p>
      </div>
    </>
  );
}
