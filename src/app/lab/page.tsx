import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/ui";
import { LabAlign } from "@/components/lab-align";
import { Sketch } from "@/components/sketch/sketch";

export const metadata: Metadata = { title: "Lab" };

const STEPS = [
  ["Talk", "Have an open conversation as a group, and record it."],
  ["Transcribe", "Paste or load the transcript in AI."],
  ["Summarise", "The AI lists insights, challenges, opportunities and questions."],
  ["Diverge", "It suggests at least three different directions, never just one."],
  ["Choose", "The group discusses, corrects, rejects and selects."],
  ["Develop", "A selected direction becomes a result linked to its theme."],
];

export default function LabPage() {
  return (
    <>
      <LabAlign />
      <PageHeader
        eyebrow="Lab · experiment"
        title={<>From<br />conversation<br />to direction</>}
        lede="Groups record their conversations and use AI as a creative facilitator: it summarises and suggests possibilities, and the group stays in control of what to develop."
        sketch="atom"
        sketchWidth={290}
        sketchClassName="sk-fly !top-[calc(50%-75px)] !right-[5%]"
        sketchOnPhone={false}
      >
        <div className="mt-8 sm:hidden" aria-hidden="true">
          <Sketch name="atom" width={220} />
        </div>
      </PageHeader>
      <Section>
        <ol className="grid gap-px overflow-hidden rounded-[var(--radius)] bg-line ring-1 ring-line sm:grid-cols-3 lg:grid-cols-6">
          {STEPS.map(([t, b], i) => (
            <li key={t} className="bg-ink-1 p-5">
              <p className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-2 font-medium">{t}</p>
              <p className="mt-1 text-sm text-ivory-dim">{b}</p>
            </li>
          ))}
        </ol>
        <p className="display mt-12 text-3xl">More to come</p>
      </Section>
    </>
  );
}
