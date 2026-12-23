import Link from "next/link";
import { Sketch, type SketchName } from "@/components/sketch/sketch";
import { Reveal, Lines, WriteOn } from "@/components/home/reveal";

export function Invitation() {
  const phrase = "What if peace went public?";
  return (
    <section className="sec" id="invitation">
      <p className="eyebrow mono-label"><span>Friday 22 January 2027</span><span>13:00 to 17:00</span><span>De Waag Society, Amsterdam</span></p>
      <h2 className="ticker big" aria-label={phrase}>
        <span className="track" aria-hidden="true">
          {[0, 1].map((k) => (
            <span key={k} className="grp">
              {[0, 1, 2].map((n) => (<span key={n}>{phrase}<i>&bull;</i></span>))}
            </span>
          ))}
        </span>
      </h2>
      <div className="cols">
        <p className="lead">World peace is increasingly disappearing from our collective imagination. As geopolitical debate becomes dominated by military strategy, arms and security, it is becoming harder to imagine a different future. While governments focus on defence, it is up to us as a public to explore new ways of building peace.</p>
        <div className="art">
          <Sketch name="t_dove" width={300} />
          <Sketch name="mybull" width={200} />
        </div>
        <div className="t">
          <p>World Peace Goes Public started with a question from social innovator Elena Simons:</p>
          <p className="q">If peace creates enormous economic value, could we use part of that value to finance peace today?</p>
          <p>This is not an activist movement, but an open, constructive experiment, a public lab. We want to connect people across disciplines, combine different forms of expertise and imagination, and generate new ways to develop, organise and finance peace.</p>
          <p>We invite curious minds who are willing to look beyond familiar perspectives, share their expertise and explore what we can build together.</p>
        </div>
      </div>
    </section>
  );
}

const WAYS = [
  { k: "Time & expertise", body: "Mentor a group, give an opening talk, help organise." },
  { k: "Space or equipment", body: "Rooms, screens, laptops, catering." },
  { k: "A network", body: "Introductions to people who should be in the room." },
  { k: "Funding", body: "As a person or organisation. Pledges are an intention; we follow up personally." },
];

export function Support() {
  return (
    <section className="sec" id="support">
      <p className="eyebrow mono-label"><span>Contribute</span></p>
      <Reveal as="h2" className="big ptitle"><Lines lines={["Ways to support"]} /></Reveal>
      <div className="ways">
        {WAYS.map((w) => (
          <Link key={w.k} href="/funding/contribute" className="way">
            <h3 className="big">{w.k} <b>&rarr;</b></h3>
            <p>{w.body}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

const PROPOSALS: { n: string; t: string; sk: SketchName; w: number }[] = [
  { n: "A", t: "Tools for peacebuilders", sk: "t_dove", w: 84 },
  { n: "B", t: "Developing investable solutions for peace", sk: "mybull", w: 62 },
  { n: "C", t: "Mobilising a global movement of peacebuilders", sk: "fig3", w: 40 },
  { n: "D", t: "Collective intelligence for unforeseen paradigm shifts", sk: "globe", w: 64 },
];

export function Proposals() {
  return (
    <section className="sec" id="themes">
      <p className="eyebrow mono-label"><span>Four themes</span></p>
      <Reveal as="h2" className="big ptitle"><Lines lines={["Proposals", "we\u2019ll work on"]} /></Reveal>
      <div>
        {PROPOSALS.map((p) => (
          <Link key={p.n} href="/themes" className="th">
            <span className="mono-label">{p.n}</span>
            <h3 className="big">{p.t}</h3>
            <Sketch name={p.sk} width={p.w} />
          </Link>
        ))}
      </div>
      <p className="note">Have a theme or a problem that is missing? That is the point of the day. <Link href="/themes#suggest">Share it</Link>.</p>
    </section>
  );
}

const STEPS: { n: string; t: string; verb: string; p: string; sk: SketchName; w: number }[] = [
  { n: "01", t: "Collect", verb: "Go broad", p: "Experts open with short introductions and real problems. The group makes visible who is in the room, what they know and where they want to contribute.", sk: "duo", w: 130 },
  { n: "02", t: "Experiment", verb: "Go broad and deep", p: "Small groups talk and brainstorm together about one problem. Then take the conversation into AI to experiment with possibilities and uncover new directions.", sk: "globe", w: 200 },
  { n: "03", t: "Realise", verb: "Develop and specify", p: "Develop one idea further, using AI to build something tangible, such as a prototype or proposal.", sk: "t_dove", w: 210 },
];

export function HowItWorks() {
  return (
    <section className="sec" id="how">
      <p className="eyebrow mono-label"><span>Collect, experiment, realise</span></p>
      <Reveal as="h2" className="big ptitle"><Lines lines={["How it works"]} /></Reveal>
      <div>
        {STEPS.map((s) => (
          <div key={s.n} className="step">
            <span className="n mono-label">{s.n}</span>
            <h3 className="big">{s.t}</h3>
            <p>{s.p}<span className="tag mono-label">{s.verb}</span></p>
            <Sketch name={s.sk} width={s.w} />
          </div>
        ))}
      </div>
      <p className="note"><Link href="/programme">How the day works &rarr;</Link></p>
    </section>
  );
}

export function LatestActivity({ children }: { children: React.ReactNode }) {
  return (
    <section className="sec act" id="activity">
      <div className="head mono-label"><span>Latest activity</span><span>Live from the platform</span></div>
      <Reveal as="h2" className="big ptitle"><Lines lines={["What is happening"]} /></Reveal>
      {children}
      <p className="more"><Link href="/activity">All activity &rarr;</Link></p>
    </section>
  );
}

export function EndSection() {
  return (
    <section className="dark end" id="end">
      <div className="endin">
        <WriteOn />
        <Reveal as="h2" className="big"><Lines lines={["Peace deserves", "the same speed,", "talent and", "ambition"]} /></Reveal>
        <Sketch name="mybull" width={250} className="abs endbull" style={{ right: "3.5%" }} />
        <div className="cta">
          <LinkButtonLike href="/join">Join by invitation</LinkButtonLike>
          <LinkButtonLike href="/themes#suggest">Share a theme or problem</LinkButtonLike>
        </div>
      </div>
    </section>
  );
}

function LinkButtonLike({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href}>{children} <b>&rarr;</b></Link>;
}
