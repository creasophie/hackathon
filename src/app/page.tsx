import Link from "next/link";
import { LiveRefresh } from "@/components/engagement/live-refresh";
import { artworks, artworksByArtist, pickArtwork } from "@/content/artworks";
import { getKeyDecisionMap, getKeyDecisions } from "@/lib/key-decisions";
import { getPulse, getRecentActivity } from "@/lib/art-pulse";
import { CollectiveNetwork } from "@/components/home/collective-network";
import { ArtCredit, ArtImage } from "@/components/art/art-image";
import { Ticker } from "@/components/home/ticker";
import { ActivityList } from "@/components/home/activity-list";
import { LinkButton } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/layout-bits";

export const dynamic = "force-dynamic";

const STATUS_WORD: Record<string, string> = { open: "open, not decided", proposed: "proposed, not confirmed", decided: "decided" };

const WAYS = [
  { href: "/organise", n: "01", title: "Organise", body: "Join a working group, claim a task, move a milestone.", mood: "collective" },
  { href: "/decide", n: "02", title: "Decide", body: "Propose, debate and vote on date, venue, format and themes.", mood: "network" },
  { href: "/programme", n: "03", title: "Programme", body: "Shape the challenges, sessions and the people on stage.", mood: "future" },
  { href: "/resources", n: "04", title: "Venue & funding", body: "Scout spaces, bring partners, keep the budget transparent.", mood: "economy" },
  { href: "/people", n: "05", title: "People", body: "Find hackers, makers, peace builders. Form a team.", mood: "human" },
  { href: "/results", n: "06", title: "Results", body: "Follow the projects that continue after the weekend.", mood: "energy" },
];

export default async function Home() {
  const [kd, decisions, pulse, recent] = await Promise.all([
    getKeyDecisionMap().catch(() => ({}) as Awaited<ReturnType<typeof getKeyDecisionMap>>),
    getKeyDecisions().catch(() => []),
    getPulse(),
    getRecentActivity(8),
  ]);
  const bets = artworksByArtist("nicolas-bets");
  const hero = bets.find((a) => a.width > a.height) ?? bets[0] ?? artworks[0];
  const open = decisions.filter((d) => d.status !== "decided");
  const date = kd.date;
  const venue = kd.venue;
  const strip = [...bets, ...artworks.filter((a) => a.artistSlug !== "nicolas-bets")].slice(0, 10);

  return (
    <>
      <LiveRefresh />
      {/* HERO */}
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute inset-0 kenburns">
            <ArtImage art={hero} seed="hero" priority sizes="100vw" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-transparent to-transparent" />
          <div className="absolute -left-1/4 top-1/3 size-[60vmax] rounded-full bg-signal/15 blur-3xl drift" />
        </div>
        <div className="wrap pb-10 pt-32 sm:pb-16">
          <p className="eyebrow rise mb-6 flex items-center gap-3">
            <span className="pulse-dot inline-block size-2 rounded-full bg-lime text-lime" /> Live · being organised in the open
          </p>
          <h1 className="display rise rise-2 text-[clamp(3.4rem,13vw,12.5rem)] leading-[0.86] text-glow">
            World Peace
            <br />
            <em className="text-signal">Goes</em> Public
          </h1>
          <p className="rise rise-3 mt-8 max-w-2xl text-lg leading-relaxed text-ivory-dim sm:text-xl">
            A hackathon we are building together — planned for{" "}
            <span className="text-ivory">{date ? date.value.replace(/\s*\(.*\)\s*$/, "") : "mid-January 2027"}</span>, Amsterdam.
          </p>
          <div className="rise rise-3 mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ivory-mute">
            {date ? (
              <Link href="/decide" className="hover:text-ivory">
                Date: {date.value.replace(/\s*\(.*\)\s*$/, "")} — <span className="text-signal">{STATUS_WORD[date.status]}</span>
              </Link>
            ) : null}
            {venue ? (
              <Link href="/decide" className="hover:text-ivory">
                Venue: {venue.value.replace(/\s*\(.*\)\s*$/, "")} — <span className="text-violet">{venue.status === "proposed" ? "envisioned, not confirmed" : STATUS_WORD[venue.status]}</span>
              </Link>
            ) : null}
          </div>
          <div className="rise rise-4 mt-10 flex flex-wrap gap-3">
            <LinkButton href="/join" size="lg" className="glow-signal">Join the initiative</LinkButton>
            <LinkButton href="/decide" size="lg" variant="secondary">Decide with us</LinkButton>
          </div>
          <ArtCredit art={hero} className="mt-10 text-right" />
        </div>
        <Ticker />
      </section>

      {/* PRINCIPLE */}
      <section className="wrap py-24 sm:py-36">
        <p className="eyebrow mb-8">Guiding principle</p>
        <p className="display max-w-5xl text-[clamp(2.2rem,6vw,5.2rem)] leading-[1]">
          The website is not where you learn about the initiative.{" "}
          <span className="text-signal">It is where it happens.</span>
        </p>
        <p className="mt-8 max-w-xl text-ivory-dim">
          Every team, task, decision, venue lead and euro lives here as real data. Nothing is staged, nothing is assumed —
          the hackathon is organised on this platform, by the people on it.
        </p>
      </section>

      {/* PULSE */}
      <section className="relative isolate border-y border-line">
        <div className="absolute inset-0 -z-10 aurora" />
        <div className="absolute inset-0 -z-10 hairline-grid opacity-60" />
        <div className="wrap grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow mb-3 flex items-center gap-3">
              <span className="pulse-dot inline-block size-2 rounded-full bg-lime text-lime" /> Live pulse
            </p>
            <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">What is happening, right now.</h2>
            <div className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] bg-line ring-1 ring-line sm:grid-cols-3">
              {[
                { l: "People", v: pulse.users, c: "var(--ivory)", h: "/people" },
                { l: "Working groups", v: pulse.groups, c: "var(--violet)", h: "/organise" },
                { l: "Proposals", v: pulse.proposals, c: "var(--signal)", h: "/decide" },
                { l: "Ideas", v: pulse.ideas, c: "var(--cyan)", h: "/decide" },
                { l: "Tasks done", v: `${pulse.tasksDone}/${pulse.tasks}`, c: "var(--lime)", h: "/organise" },
                { l: "Open questions", v: open.length, c: "var(--signal)", h: "/decide" },
              ].map((s) => (
                <Link key={s.l} href={s.h} className="group bg-ink/90 p-5 transition hover:bg-ink-2">
                  <p className="eyebrow">{s.l}</p>
                  <p className="display mt-3 text-5xl tabular-nums sm:text-6xl" style={{ color: s.c }}>{s.v}</p>
                </Link>
              ))}
            </div>
            {pulse.tasks > 0 ? (
              <div className="mt-6">
                <Progress value={pulse.tasksDone / pulse.tasks} color="var(--lime)" />
                <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ivory-mute">
                  {Math.round((pulse.tasksDone / pulse.tasks) * 100)}% of organising tasks completed
                </p>
              </div>
            ) : null}
            <div className="mt-10">
              <CollectiveNetwork counts={pulse} />
            </div>
          </div>
          <div className="rounded-[var(--radius)] bg-ink/80 p-5 ring-1 ring-inset ring-line backdrop-blur sm:p-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="eyebrow">Latest activity</p>
              <Link href="/activity" className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-signal hover:text-ivory">All activity →</Link>
            </div>
            <ActivityList rows={recent} dense />
          </div>
        </div>
      </section>

      {/* OPEN QUESTIONS */}
      <section className="wrap py-20 sm:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Nothing is decided yet</p>
            <h2 className="display text-[clamp(2.2rem,5vw,4rem)]">Open questions</h2>
          </div>
          <LinkButton href="/decide" variant="secondary">Go to Decide →</LinkButton>
        </div>
        {decisions.length === 0 ? (
          <p className="text-ivory-dim">The key decisions are being set up. <Link className="text-signal underline" href="/decide">Start a proposal</Link>.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {decisions.map((d, i) => {
              const art = pickArtwork(`kd-${d.key}`);
              return (
                <Link key={d.key} href="/decide" className="group relative isolate flex min-h-64 flex-col justify-between overflow-hidden rounded-[var(--radius)] p-5 ring-1 ring-inset ring-line transition duration-500 hover:-translate-y-1 hover:ring-line-strong">
                  <div className="absolute inset-0 -z-10 opacity-30 transition duration-700 group-hover:scale-110 group-hover:opacity-55">
                    <ArtImage art={art} seed={d.key} thumb sizes="(min-width:1024px) 25vw, 50vw" />
                  </div>
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/40" />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[0.7rem] text-ivory-mute">{String(i + 1).padStart(2, "0")} · {d.label}</span>
                    <StatusBadge status={d.status} />
                  </div>
                  <div>
                    <p className="display text-2xl leading-tight">{d.question}</p>
                    <p className="mt-3 text-sm text-ivory-dim">{d.value}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* WAYS */}
      <section className="wrap pb-20 sm:pb-28">
        <p className="eyebrow mb-3">Six ways to take part</p>
        <h2 className="display mb-10 text-[clamp(2.2rem,5vw,4rem)]">Pick your door in.</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WAYS.map((w) => {
            const art = pickArtwork(`way-${w.href}`, w.mood);
            return (
              <Link key={w.href} href={w.href} className="group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[var(--radius)] p-6 ring-1 ring-inset ring-line">
                <div className="absolute inset-0 -z-10 transition duration-1000 ease-[var(--ease)] group-hover:scale-110">
                  <ArtImage art={art} seed={w.href} thumb sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" />
                </div>
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-transparent transition group-hover:via-ink/40" />
                <span className="absolute right-5 top-5 font-mono text-xs text-ivory/70">{w.n}</span>
                <p className="display text-4xl sm:text-5xl">
                  {w.title} <span className="inline-block text-signal transition group-hover:translate-x-1">→</span>
                </p>
                <p className="mt-2 max-w-xs text-sm text-ivory-dim">{w.body}</p>
                {art ? <ArtCredit art={art} className="mt-4 text-ivory/50" /> : null}
              </Link>
            );
          })}
        </div>
      </section>

      {/* ART STRIP */}
      {strip.length > 0 ? (
        <section className="border-y border-line py-14">
          <div className="wrap mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">The collection</p>
              <h2 className="display text-[clamp(2rem,4vw,3.2rem)]">Art carries the story.</h2>
            </div>
            <LinkButton href="/art" variant="secondary">See the collection →</LinkButton>
          </div>
          <div className="flex snap-x gap-4 overflow-x-auto px-[var(--gutter)] pb-4">
            {strip.map((a) => (
              <Link key={a.slug} href={`/art/${a.artistSlug}`} className="group w-[72vw] shrink-0 snap-start sm:w-[34vw] lg:w-[24vw]">
                <div className="relative overflow-hidden rounded-[var(--radius)] ring-1 ring-inset ring-line" style={{ aspectRatio: `${a.width}/${a.height}`, maxHeight: "60vh" }}>
                  <ArtImage art={a} thumb sizes="(min-width:1024px) 24vw, 72vw" className="transition duration-700 group-hover:scale-105" />
                </div>
                <ArtCredit art={a} className="mt-2" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* CTA */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 aurora" />
        <div className="wrap py-24 text-center sm:py-36">
          <p className="eyebrow mb-6">Hackers · makers · peace builders · entrepreneurs · students · partners</p>
          <h2 className="display mx-auto max-w-4xl text-[clamp(2.6rem,8vw,7rem)] leading-[0.92]">
            Peace is the best investment <em className="text-signal">nobody has made yet.</em>
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <LinkButton href="/join" size="lg" className="glow-signal">Join the initiative</LinkButton>
            <LinkButton href="/vision" size="lg" variant="secondary">Read the vision</LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
