import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Section, StatusBadge, MembersOnly } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ActionForm } from "@/components/programme/action-form";
import { SESSION_KINDS, getSessions, getSpeakers, getThemes } from "@/lib/programme";
import { METHOD_STAGES, STAGE_INFO } from "@/lib/taxonomy";
import { getUpvotes } from "@/lib/engagement";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { proposeSession, scheduleSession } from "../actions";

export const metadata = { title: "Sessions & ideas · Programme" };

const fieldCls = "rounded-[var(--radius-sm)] bg-ink-2 px-2 py-1.5 text-sm ring-1 ring-inset ring-line outline-none focus:ring-signal/70";

export default async function SchedulePage() {
  if (!(await getCurrentUser())) return <MembersOnly eyebrow="Programme" title="Sessions and ideas" next="/programme/schedule" />;
  const [user, sessions, kd, themes, speakers] = await Promise.all([getCurrentUser(), getSessions(), getKeyDecisionMap(), getThemes(), getSpeakers()]);
  const votes = await getUpvotes("session", sessions.map((s) => s.id), user?.id);
  const steward = isSteward(user);
  const scheduled = sessions.filter((s) => s.status === "scheduled" && s.day);
  const pending = sessions
    .filter((s) => s.status !== "scheduled")
    .sort((a, b) => (votes.counts.get(b.id) ?? 0) - (votes.counts.get(a.id) ?? 0));
  const date = kd.date;

  return (
    <>
      <PageHeader eyebrow="Programme · sessions" title="Sessions & ideas" lede="The organising team shapes the programme. Everyone can suggest a session, an activity or a format; support the ideas you like." />
      <ProgrammeTabs active="/programme/schedule" />
      <Section>
        <Card className="mb-8 flex flex-wrap items-center gap-3">
          <span className="eyebrow">Event date</span>
          <span>{date?.value ?? "To be decided"}</span>
          {date ? <StatusBadge status={date.status} /> : null}
          <span className="text-sm text-ivory-mute">Days are shown relative to the event (Day 1, Day 2…).</span>
        </Card>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].filter((d) => d === 1 || scheduled.some((s) => s.day === d)).map((d) => {
            const items = scheduled.filter((s) => s.day === d);
            return (
              <div key={d} className="rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                <h2 className="display mb-3 text-3xl">Day {d}</h2>
                {items.length === 0 ? <p className="text-sm text-ivory-mute">Nothing scheduled yet.</p> : (
                  <ol className="grid gap-2">
                    {items.map((s) => (
                      <li key={s.id} className="rounded-[var(--radius-sm)] bg-ink-2 p-3">
                        <p className="font-mono text-xs text-signal">{s.startTime}{s.endTime ? `–${s.endTime}` : ""}{s.room ? ` · ${s.room}` : ""}{s.stage ? ` · ${STAGE_INFO[s.stage].label}` : ""}</p>
                        <p className="mt-1 font-medium">{s.title}</p>
                        <p className="text-xs text-ivory-mute">{humanize(s.kind)}{s.hostName ? ` · ${s.hostName}` : ""}</p>
                        {steward ? (
                          <form action={scheduleSession} className="mt-2">
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="intent" value="unschedule" />
                            <button type="submit" className="text-xs text-ivory-mute hover:text-danger">Unschedule</button>
                          </form>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      </Section>
      <Section eyebrow="Proposals" title="Proposed sessions">
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <div>
            {pending.length === 0 ? <EmptyState title="No open proposals" body="Propose a talk, workshop or ritual for the hackathon." /> : (
              <ul className="grid gap-3">
                {pending.map((s) => (
                  <li key={s.id}>
                    <Card className="flex gap-4">
                      <UpvoteButton targetType="session" targetId={s.id} count={votes.counts.get(s.id) ?? 0} upvoted={votes.mine.has(s.id)} signedIn={!!user} path="/programme/schedule" className="h-fit" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-medium">{s.title}</h3>
                          <StatusBadge status={s.status} />
                          <Badge tone="muted">{humanize(s.kind)}</Badge>
                        </div>
                        {s.hostName ? <p className="text-sm text-ivory-dim">Host: {s.hostName}</p> : null}
                        <p className="mt-2 text-sm text-ivory-dim">{s.description}</p>
                        {steward ? (
                          <div className="mt-3 grid gap-2">
                            <div className="flex flex-wrap gap-2">
                              {s.status !== "accepted" ? (
                                <form action={scheduleSession}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="intent" value="accept" /><Button type="submit" size="sm" variant="secondary">Accept</Button></form>
                              ) : null}
                              {s.status !== "declined" ? (
                                <form action={scheduleSession}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="intent" value="decline" /><Button type="submit" size="sm" variant="ghost">Decline</Button></form>
                              ) : null}
                            </div>
                            <form action={scheduleSession} className="flex flex-wrap items-end gap-2">
                              <input type="hidden" name="id" value={s.id} />
                              <input type="hidden" name="intent" value="schedule" />
                              <select name="day" aria-label="Day" className={fieldCls} defaultValue="1"><option value="1">Day 1</option><option value="2">Day 2</option><option value="3">Day 3</option></select>
                              <input name="startTime" type="time" required aria-label="Start" className={fieldCls} />
                              <input name="endTime" type="time" aria-label="End" className={fieldCls} />
                              <input name="room" placeholder="Room" aria-label="Room" className={`${fieldCls} w-28`} />
                              <select name="stage" aria-label="Stage" className={fieldCls} defaultValue={s.stage ?? ""}>
                                <option value="">No stage</option>
                                {METHOD_STAGES.map((st) => <option key={st} value={st}>{STAGE_INFO[st].label}</option>)}
                              </select>
                              <Button type="submit" size="sm" variant="lime">Schedule</Button>
                            </form>
                          </div>
                        ) : null}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Card className="h-fit" id="propose">
            <h2 className="display mb-4 text-2xl">{steward ? "Add a session" : "Suggest a session"}</h2>
            {user ? (
              <ActionForm action={proposeSession} submitLabel={steward ? "Add session" : "Suggest session"} pendingLabel="Saving…">
                <Field label="Title" htmlFor="p-title"><Input id="p-title" name="title" required /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Kind" htmlFor="p-kind">
                    <Select id="p-kind" name="kind" defaultValue="talk">{SESSION_KINDS.map((k) => <option key={k} value={k}>{humanize(k)}</option>)}</Select>
                  </Field>
                  <Field label="Stage" htmlFor="p-stage">
                    <Select id="p-stage" name="stage" defaultValue="">
                      <option value="">Not sure</option>
                      {METHOD_STAGES.map((st) => <option key={st} value={st}>{STAGE_INFO[st].label}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="Description" htmlFor="p-desc"><Textarea id="p-desc" name="description" required rows={4} /></Field>
                <Field label="Theme (optional)" htmlFor="p-theme">
                  <Select id="p-theme" name="themeId" defaultValue="">
                    <option value="">None</option>
                    {themes.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                  </Select>
                </Field>
                <Field label="Host" htmlFor="p-host" hint="Defaults to your name"><Input id="p-host" name="hostName" /></Field>
                {steward ? (
                  <>
                    <Field label="Expert (optional)" htmlFor="p-speaker">
                      <Select id="p-speaker" name="speakerId" defaultValue="">
                        <option value="">None</option>
                        {speakers.map(({ speaker: sp }) => <option key={sp.id} value={sp.id}>{sp.name}</option>)}
                      </Select>
                    </Field>
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Day" htmlFor="p-day"><Select id="p-day" name="day" defaultValue="1"><option value="1">1</option><option value="2">2</option><option value="3">3</option></Select></Field>
                      <Field label="Start" htmlFor="p-start"><Input id="p-start" name="startTime" type="time" /></Field>
                      <Field label="End" htmlFor="p-end"><Input id="p-end" name="endTime" type="time" /></Field>
                    </div>
                    <p className="text-xs text-ivory-mute">With a start time the session goes straight into the run of show.</p>
                  </>
                ) : null}
              </ActionForm>
            ) : (
              <LinkButton href="/login?next=/programme/schedule">Sign in to propose</LinkButton>
            )}
          </Card>
        </div>
      </Section>
    </>
  );
}
