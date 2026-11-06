import type { Metadata } from "next";
import Link from "next/link";
import { artworks, artworksByArtist, pickArtwork } from "@/content/artworks";
import { ArtCredit, ArtImage } from "@/components/art/art-image";
import { Ticker } from "@/components/home/ticker";
import { LinkButton } from "@/components/ui/button";
import { TechStudy, type TechKind } from "@/components/art/tech-study";

export const metadata: Metadata = {
  title: "Vision",
  description: "Peace as the world's most valuable investment. Why a hackathon, who it is for, and how we build it together.",
};

const AUDIENCE = [
  ["Hackers & makers", "Build prototypes that make trust, prevention and cooperation measurable and tradeable."],
  ["AI & tech", "Bring models, data and infrastructure to the hardest coordination problem we have."],
  ["Peace builders", "Bring decades of field knowledge on what actually prevents conflict."],
  ["Entrepreneurs", "Turn ideas into ventures that keep going after the weekend."],
  ["Students & creatives", "Question the frame, design the story, make it impossible to ignore."],
  ["Sponsors & partners", "Invest in the returns no balance sheet records yet — openly, on transparent terms."],
];

const CAPITALS = [
  { k: "Social capital", c: "var(--violet)", body: "Trust, relationships and networks between people who would otherwise never meet." },
  { k: "Human capital", c: "var(--cyan)", body: "Skills, knowledge, time and imagination — the energy people bring and grow together." },
  { k: "Financial capital", c: "var(--signal)", body: "Money and in-kind support, accepted on public terms and accounted for in the open." },
];

const PHASES = [
  { n: "I", t: "Organise", d: "Now", body: "On this platform: teams, decisions, venue, programme and funding — built in the open by everyone who joins." },
  { n: "II", t: "Hackathon", d: "Planned mid-January 2027", body: "An intense gathering in Amsterdam where challenges become prototypes. Date and venue still being decided." },
  { n: "III", t: "Continuation", d: "After", body: "Projects with momentum continue: pilots, ventures, partnerships. Results are tracked here, publicly." },
];

export default function VisionPage() {
  const bets = artworksByArtist("nicolas-bets");
  const hero = bets.find((a) => a.width > a.height) ?? bets[0] ?? artworks[0];
  const a1 = pickArtwork("vision-ipo", "economy");
  const a2 = pickArtwork("vision-hack", "ai");
  const a3 = pickArtwork("vision-phases", "future");

  return (
    <>
      <header className="relative isolate flex min-h-[92svh] flex-col justify-end overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 kenburns">
            <ArtImage art={hero} seed="vision" priority />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/10" />
        </div>
        <div className="wrap pb-12 pt-32">
          <p className="eyebrow mb-5">Vision · mission · ambition</p>
          <h1 className="display text-[clamp(3rem,10vw,9.5rem)] leading-[0.88]">
            Peace is the world&rsquo;s most <em className="text-signal">valuable investment.</em>
          </h1>
          <ArtCredit art={hero} className="mt-10" />
        </div>
        <Ticker />
      </header>

      {/* The concept */}
      <section className="wrap grid gap-12 py-20 sm:py-28 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="eyebrow mb-4">The concept · PEACE IPO</p>
          <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">What if peace went public?</h2>
          <div className="mt-6 grid gap-4 text-lg leading-relaxed text-ivory-dim">
            <p>
              We spend vast sums on the consequences of conflict and almost nothing on its prevention. The PEACE IPO concept flips
              the frame: treat peace as an asset — the most valuable one we have — and invite everyone to invest in it.
            </p>
            <p>
              Not with a slogan, but with work: prototypes, ventures, partnerships and public accounting of what it takes.
              The original idea is by <span className="text-ivory">Elena Simons (2008)</span>.
            </p>
          </div>
          <a href="https://world-peace-goes-public.vercel.app/" target="_blank" rel="noreferrer" className="mt-6 inline-block font-mono text-[0.7rem] uppercase tracking-[0.12em] text-signal hover:text-ivory">
            Visit the PEACE IPO concept ↗
          </a>
        </div>
        <figure>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] ring-1 ring-inset ring-line">
            <ArtImage art={a1} seed="ipo" sizes="(min-width:1024px) 50vw, 100vw" />
          </div>
          <figcaption className="mt-2"><ArtCredit art={a1} /></figcaption>
        </figure>
      </section>

      {/* Why a hackathon */}
      <section className="relative isolate overflow-hidden border-y border-line">
        <div className="absolute inset-0 -z-10 opacity-35">
          <ArtImage art={a2} seed="hack" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        <div className="wrap py-20 sm:py-32">
          <p className="eyebrow mb-4">Why a hackathon</p>
          <p className="display max-w-4xl text-[clamp(2rem,5vw,4.4rem)] leading-[1]">
            Because exponential technology is changing everything — and peace deserves the same <span className="text-lime">speed, talent and ambition.</span>
          </p>
          <p className="mt-8 max-w-xl text-ivory-dim">
            A hackathon is the fastest format we know to turn a room of strangers into teams and ideas into working things. It is
            open, hands-on and accountable to what gets built.
          </p>
          <ArtCredit art={a2} className="mt-10" />
        </div>
      </section>

      {/* Exponential stack */}
      <section className="wrap py-20 sm:py-28">
        <p className="eyebrow mb-3">The exponential stack</p>
        <h2 className="display max-w-4xl text-[clamp(2.2rem,5vw,4rem)]">
          The same technologies that scale conflict can <em className="text-signal">scale peace.</em>
        </h2>
        <p className="mt-4 max-w-2xl text-ivory-dim">
          Four generative studies, one per field the hackathon hacks on. Move your pointer through them: each responds the way its
          technology does.
        </p>
        <div className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius)] bg-line ring-1 ring-line sm:grid-cols-2">
          {STACK.map((s) => (
            <Link key={s.kind} href={s.href} className="group bg-ink transition hover:bg-ink-1">
              <TechStudy kind={s.kind} label={s.alt} />
              <div className="border-t border-line p-6">
                <p className="font-mono text-xs uppercase tracking-[0.12em]" style={{ color: s.color }}>{s.tag}</p>
                <p className="display mt-2 text-3xl">{s.title}</p>
                <p className="mt-2 text-sm text-ivory-dim">{s.body}</p>
                <p className="mt-4 text-sm text-signal opacity-80 transition group-hover:opacity-100">{s.cta} →</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Who */}
      <section className="wrap py-20 sm:py-28">
        <p className="eyebrow mb-3">Who it is for</p>
        <h2 className="display mb-10 text-[clamp(2.2rem,5vw,4rem)]">Everyone who builds.</h2>
        <div className="grid gap-px overflow-hidden rounded-[var(--radius)] bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCE.map(([t, b], i) => (
            <div key={t} className="bg-ink p-6 sm:p-8">
              <p className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</p>
              <p className="display mt-4 text-3xl">{t}</p>
              <p className="mt-2 text-sm text-ivory-dim">{b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Capitals */}
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 aurora" />
        <div className="wrap py-20 sm:py-28">
          <p className="eyebrow mb-3">Three capitals</p>
          <h2 className="display mb-10 max-w-3xl text-[clamp(2.2rem,5vw,4rem)]">What we invest — and what we expect back.</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {CAPITALS.map((c) => (
              <div key={c.k} className="rounded-[var(--radius)] bg-ink-1/80 p-6 ring-1 ring-inset ring-line backdrop-blur sm:p-8">
                <span className="block h-1 w-12 rounded-full" style={{ background: c.c }} />
                <p className="display mt-6 text-4xl" style={{ color: c.c }}>{c.k}</p>
                <p className="mt-3 text-ivory-dim">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Phases */}
      <section className="wrap grid gap-12 py-20 sm:py-28 lg:grid-cols-[1fr_1.2fr]">
        <figure className="order-2 lg:order-1">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[var(--radius)] ring-1 ring-inset ring-line lg:sticky lg:top-24">
            <ArtImage art={a3} seed="phases" sizes="(min-width:1024px) 40vw, 100vw" />
          </div>
          <figcaption className="mt-2"><ArtCredit art={a3} /></figcaption>
        </figure>
        <div className="order-1 lg:order-2">
          <p className="eyebrow mb-3">Phases</p>
          <h2 className="display mb-10 text-[clamp(2.2rem,5vw,4rem)]">Organise → hackathon → continuation.</h2>
          <ol className="grid gap-8">
            {PHASES.map((p) => (
              <li key={p.n} className="grid grid-cols-[4rem_1fr] gap-4 border-t border-line pt-6">
                <span className="display text-5xl text-signal">{p.n}</span>
                <div>
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.12em] text-ivory-mute">{p.d}</p>
                  <p className="display mt-1 text-3xl">{p.t}</p>
                  <p className="mt-2 text-ivory-dim">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="wrap pb-10">
        <div className="relative isolate overflow-hidden rounded-[calc(var(--radius)*2)] p-8 ring-1 ring-inset ring-line-strong sm:p-16">
          <div className="absolute inset-0 -z-10 aurora" />
          <p className="eyebrow mb-4">Nothing is decided yet</p>
          <h2 className="display max-w-3xl text-[clamp(2.4rem,6vw,5rem)] leading-[0.95]">
            Date, venue, format, themes, funding — <em className="text-signal">decide with us.</em>
          </h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/decide" size="lg" className="glow-signal">Open questions</LinkButton>
            <LinkButton href="/join" size="lg" variant="secondary">Join the initiative</LinkButton>
          </div>
          <p className="mt-8 text-sm text-ivory-mute">
            Art throughout this page from <Link href="/art" className="text-ivory-dim underline hover:text-ivory">the collection</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

const STACK: { kind: TechKind; tag: string; title: string; body: string; cta: string; href: string; color: string; alt: string }[] = [
  {
    kind: "ai",
    tag: "AI & collective intelligence",
    title: "Seeing escalation coming",
    body: "Models that read weak signals across languages and communities, so prevention can start before violence does.",
    cta: "Early-warning challenges",
    href: "/programme/themes/early-warning-collective-intelligence",
    color: "var(--violet)",
    alt: "Generative neural lattice whose activations ripple toward the pointer",
  },
  {
    kind: "chain",
    tag: "Blockchain & verification",
    title: "Commitments you can check",
    body: "Tamper-evident records for ceasefires, aid and outcome payments, the trust infrastructure a peace economy needs.",
    cta: "Trust infrastructure",
    href: "/programme/themes/trust-infrastructure",
    color: "var(--signal)",
    alt: "Generative chain of blocks being appended and linked",
  },
  {
    kind: "bio",
    tag: "Biotech & health",
    title: "Resilience as infrastructure",
    body: "Health, food and water security remove the pressures that conflicts grow from. Prevention is also biology.",
    cta: "Propose a theme",
    href: "/programme/themes",
    color: "var(--lime)",
    alt: "Generative double helix whose twist follows the pointer",
  },
  {
    kind: "robotics",
    tag: "Robotics & hardware",
    title: "Machines that rebuild",
    body: "Demining, reconstruction and logistics: hardware that reaches where people can't safely go.",
    cta: "Submit a challenge",
    href: "/programme/challenges",
    color: "var(--cyan)",
    alt: "Generative robotic arm reaching for the pointer using inverse kinematics",
  },
];
