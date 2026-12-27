import type { Metadata } from "next";
import { MembersOnly } from "@/components/ui";
import { Sketch } from "@/components/sketch/sketch";
import { Reveal } from "@/components/home/reveal";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Programme" };

const ROWS: { tm: string; t: string[]; p: string; soft?: boolean }[] = [
  { tm: "13:00", t: ["Opening"], p: "A short welcome, then experts share real problems in three minutes each. A question circle shows who knows what. Groups of four or five form." },
  { tm: "Block 1", t: ["Collect"], p: "Small groups talk without screens while the conversation is recorded. AI then transcribes and analyses it." },
  { tm: "20 min", t: ["Break"], p: "About twenty minutes to recharge.", soft: true },
  { tm: "Block 2", t: ["Experiment", "and", "realise"], p: "In co-creation with AI, the group explores directions and ideas. After quantity comes quality. Each group picks one, develops it further and makes it tangible. Members can swap groups halfway for fresh perspectives." },
  { tm: "16:00", t: ["Presentations"], p: "Groups show what they made. Next steps are agreed." },
  { tm: "17:00", t: ["End"], p: "Time to thank the participants and to exchange details." },
];

export default async function ProgrammePage() {
  const user = await getCurrentUser();
  if (!user) return <MembersOnly eyebrow="Programme" title="Programme" next="/programme" />;
  return (
    <main className="hm">
      <section className="sec prog">
        <p className="mono-label mtag">Members only</p>
        <Reveal as="h2" className="big ptitle">
          <span className="ln"><span>Programme</span></span>
        </Reveal>
        <div className="progglobe sm:hidden" aria-hidden="true">
          <Sketch name="globe" width={160} />
        </div>
        <div className="hidden sm:block" aria-hidden="true" style={{ position: "absolute", right: "6%", top: "clamp(70px, 8vw, 130px)", transform: "scaleX(-1)" }}>
          <Sketch name="mybull" timed width={200} className="sk-fly" />
        </div>
        {ROWS.map((r) => (
          <div key={r.tm} className={`pr${r.soft ? " soft" : ""}`}>
            <div className="tm">{r.tm}</div>
            <h3 className="big">
              {r.t.map((w, i) => (
                <span key={w}>
                  {i ? <br /> : null}
                  {w}
                </span>
              ))}
            </h3>
            <p>{r.p}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
