import type { Metadata } from "next";
import Link from "next/link";
import { Card, LinkButton, MembersNote, MembersOnly, PageHeader, Section, StatusBadge } from "@/components/ui";
import { ProgrammeTabs } from "@/components/programme/nav";
import { MethodStages } from "@/components/method/stages";
import { EditableContent } from "@/components/content/editable-content";
import { Discussion } from "@/components/engagement/discussion";
import { getSessions, getSpeakers, getThemes } from "@/lib/programme";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getCurrentUser, isSteward } from "@/lib/session";
import { METHOD_STAGES, type MethodStage } from "@/lib/taxonomy";
import { humanize } from "@/lib/utils";

export const metadata: Metadata = { title: "Programme" };

const FACTS = ["date", "venue", "format", "capacity"] as const;

/** Examples from the organisers' conversation; the community adds its own below. */
const CIRCLE_EXAMPLES = [
  "Who has worked with AI for more than a year? More than three years?",
  "Who has ever been hacked?",
  "Who has had a crypto wallet, and for how long?",
  "Who has ever been part of a peace negotiation?",
];

export default async function ProgrammePage() {
  const [user, sessions, speakers, themes, kd] = await Promise.all([getCurrentUser(), getSessions(), getSpeakers(), getThemes(), getKeyDecisionMap()]);
  if (!user) return <MembersOnly eyebrow="Programme" title="How the day works" next="/programme" />;
  const placed = sessions
    .filter((s) => s.status === "scheduled" || s.status === "accepted")
    .sort((a, b) => (a.day ?? 9) - (b.day ?? 9) || (a.startTime ?? "99").localeCompare(b.startTime ?? "99"));
  const byStage = (st: MethodStage) => placed.filter((s) => s.stage === st);
  const unstaged = placed.filter((s) => !s.stage || !(METHOD_STAGES as readonly string[]).includes(s.stage));
  const confirmed = speakers.filter((s) => s.speaker.status === "confirmed");
  const selected = themes.filter((t) => t.status === "adopted" && !t.parentId);
  const steward = isSteward(user);

  const list = (items: typeof placed) =>
    items.length ? (
      <ul className="grid gap-2">
        {items.map((s) => (
          <li key={s.id} className="text-sm">
            <span className="font-mono text-xs text-signal">{s.startTime ? `${s.startTime}${s.endTime ? `–${s.endTime}` : ""}` : "time tbd"}</span>
            <p className="font-medium">{s.title}</p>
            <p className="text-xs text-ivory-mute">{humanize(s.kind)}{s.hostName ? ` · ${s.hostName}` : ""}</p>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-ivory-mute">Being shaped by the organisers.</p>
    );

  return (
    <>
      <PageHeader sketch="globe"
        eyebrow="Programme"
        title="Collect, experiment, realise"
        lede="The hackathon is the start of a collaborative process. We go broad to gather knowledge, broad and deep to explore possibilities, and develop and specify to make something tangible."
        actions={
          <>
            <LinkButton href="/programme/schedule#propose">{steward ? "Add a session" : "Suggest something for the programme"}</LinkButton>
            <LinkButton href="/themes" variant="secondary">See the themes</LinkButton>
          </>
        }
      />
      <ProgrammeTabs active="/programme" signedIn={!!user} />

      <Section>
        <MethodStages extra={user ? { collect: list(byStage("collect")), experiment: list(byStage("experiment")), realize: list(byStage("realize")) } : undefined} />
        {!user ? (
          <div className="mt-8">
            <MembersNote next="/programme">The details of how the day builds up, the sessions, the questions for the circle and the challenges are for members.</MembersNote>
          </div>
        ) : null}
        {user && unstaged.length ? (
          <div className="mt-6">
            <p className="eyebrow mb-2">Also on the programme</p>
            {list(unstaged)}
          </div>
        ) : null}
      </Section>

      {user ? (<>
      <Section id="format">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <EditableContent contentKey="programme.format" path="/programme" />
          <Discussion targetType="page" targetId="programme-format" path="/programme" title="Add to the proposal" />
        </div>
      </Section>

      <Section id="circle" eyebrow="Collect" title="Questions for the circle">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid max-w-3xl content-start gap-4 text-ivory-dim">
            <p>
              Instead of a round of introductions, the opening is a circle. We ask questions and everyone to whom a question applies steps
              forward. In a few minutes the whole group sees who is in the room, what they know and what they care about. Anyone can ask a
              question of their own, and nobody has to step forward.
            </p>
            <ul className="grid gap-2 text-ivory">
              {CIRCLE_EXAMPLES.map((q) => (
                <li key={q} className="flex gap-3">
                  <span aria-hidden className="text-signal">○</span>
                  {q}
                </li>
              ))}
            </ul>
          </div>
          <Discussion targetType="page" targetId="circle-questions" path="/programme" title="Suggest a question" />
        </div>
      </Section>

      </>) : null}

      <Section eyebrow="The setting" title="What we know so far">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.filter((k) => user || k !== "venue").map((k) => {
            const d = kd[k];
            if (!d) return null;
            return (
              <Card key={k} className="grid content-start gap-2 p-5 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="eyebrow">{d.label}</p>
                  <StatusBadge status={d.status} />
                </div>
                <p>{d.value}</p>
              </Card>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ivory-mute">
          These are kept as open decisions until confirmed. <Link href="/venue" className="underline">Venue details</Link>
        </p>
      </Section>

      <Section eyebrow="Opening" title="Experts and themes">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <p className="eyebrow mb-3">{confirmed.length} confirmed expert{confirmed.length === 1 ? "" : "s"}</p>
            {confirmed.length ? (
              <ul className="grid gap-2">
                {confirmed.map(({ speaker: s }) => (
                  <li key={s.id}>
                    <Link href={`/experts/${s.id}`} className="font-medium hover:text-signal">{s.name}</Link>
                    <p className="text-sm text-ivory-dim">{s.talkTitle ?? s.expertise}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ivory-mute">Experts open the day with three-minute introductions. <Link href="/experts" className="text-signal underline">See who is suggested</Link>.</p>
            )}
          </Card>
          <Card>
            <p className="eyebrow mb-3">{selected.length} selected theme{selected.length === 1 ? "" : "s"}</p>
            {selected.length ? (
              <ul className="grid gap-2">
                {selected.map((t) => (
                  <li key={t.id}><Link href={`/themes/${t.slug}`} className="font-medium hover:text-signal">{t.title}</Link></li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ivory-mute">Themes are selected from what the community shares. <Link href="/themes" className="text-signal underline">Share one</Link>.</p>
            )}
          </Card>
        </div>
      </Section>
    </>
  );
}
