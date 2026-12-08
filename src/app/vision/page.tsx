import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { MethodStages } from "@/components/method/stages";

export const metadata: Metadata = {
  title: "Vision",
  description: "What if peace went public? Because exponential technology is changing everything, and peace deserves the same speed, talent and ambition.",
};

const POINTS = [
  {
    t: "Anyone can build now",
    b: "Exponential technology, AI above all, has made building software possible for almost anyone. A peace negotiator, a financial expert, an artist and a developer at one table can make digital products none of them could make alone.",
  },
  {
    t: "From negative to positive peace",
    b: "Negative peace is the absence of violence. Positive peace is actively building the conditions for it: trust, fair institutions, opportunity, shared stories. When you build something together, you are already building positive peace.",
  },
  {
    t: "Peace as a public effort",
    b: "Peace is too important to leave to a few institutions. We want to make it a public, collaborative effort: open to everyone who has knowledge, skills, imagination or resources to contribute.",
  },
];

export default function VisionPage() {
  return (
    <>
      <header className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10 aurora" aria-hidden />
        <div className="wrap pb-16 pt-32 sm:pb-24 sm:pt-44">
          <p className="eyebrow mb-6">Vision</p>
          <h1 className="display rise max-w-5xl text-[clamp(3rem,9vw,7.5rem)]">
            What if peace <span className="text-signal">went public?</span>
          </h1>
          <p className="rise rise-2 mt-8 max-w-3xl text-[clamp(1.25rem,2.4vw,1.75rem)] leading-snug text-ivory-dim">
            Because exponential technology is changing everything, and peace deserves the same speed, talent and ambition.
          </p>
        </div>
      </header>

      <section className="wrap grid gap-10 py-16 sm:py-24 md:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.t}>
            <h2 className="text-xl font-medium">{p.t}</h2>
            <p className="mt-3 leading-relaxed text-ivory-dim">{p.b}</p>
          </div>
        ))}
      </section>

      <section className="wrap pb-16 sm:pb-24">
        <p className="eyebrow mb-3">How we work</p>
        <h2 className="display mb-8 max-w-3xl text-[clamp(2rem,4.5vw,3.4rem)]">The hackathon is the beginning of a collaborative process.</h2>
        <MethodStages />
      </section>

      <section className="border-y border-line bg-ink-1">
        <div className="wrap grid gap-6 py-14 md:grid-cols-[1fr_1.2fr] md:items-center">
          <p className="display text-[clamp(1.8rem,3.6vw,2.8rem)]">Peace is the world&rsquo;s most valuable investment.</p>
          <div className="grid gap-3 text-ivory-dim">
            <p>
              World Peace Goes Public builds on the PEACE IPO concept: treat peace as an asset, the most valuable one we have, and invite everyone to
              invest in it. Not with a slogan, but with work. The original idea is by <span className="text-ivory">Elena Simons (2008)</span>.
            </p>
            <a href="https://world-peace-goes-public.vercel.app/" target="_blank" rel="noreferrer" className="text-sm text-signal underline">
              The PEACE IPO concept ↗
            </a>
          </div>
        </div>
      </section>

      <section className="wrap py-20 text-center sm:py-28">
        <h2 className="display mx-auto max-w-3xl text-[clamp(2rem,5vw,3.8rem)]">Bring what you know.</h2>
        <p className="mx-auto mt-4 max-w-xl text-ivory-dim">
          Share a real problem in a sentence or two, see who else is here, or join a group on the day.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton href="/themes#suggest" size="lg">Share a theme</LinkButton>
          <LinkButton href="/people" size="lg" variant="secondary">See who is here</LinkButton>
        </div>
        <p className="mt-6 text-sm text-ivory-mute">
          Joining is by invitation for now. <Link href="/join" className="underline">How it works</Link>
        </p>
      </section>
    </>
  );
}
