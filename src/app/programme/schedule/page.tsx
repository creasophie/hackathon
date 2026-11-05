import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ActionForm } from "@/components/programme/action-form";
import { SESSION_KINDS, getSessions } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { proposeSession, scheduleSession } from "../actions";

export const metadata = { title: "Schedule · Programme" };

const fieldCls = "rounded-[var(--radius-sm)] bg-ink-2 px-2 py-1.5 text-sm ring-1 ring-inset ring-line outline-none focus:ring-signal/70";

export default async function SchedulePage() {
  const [user, sessions, kd] = await Promise.all([getCurrentUser(), getSessions(), getKeyDecisionMap()]);
  const votes = await getUpvotes("session", sessions.map((s) => s.id), user?.id);
  const steward = isSteward(user);
  const scheduled = sessions.filter((s) => s.status === "scheduled" && s.day);
  const pending = sessions
    .filter((s) => s.status !== "scheduled")
    .sort((a, b) => (votes.counts.get(b.id) ?? 0) - (votes.counts.get(a.id) ?? 0));
  const date = kd.date;

  return (
    <>
      <PageHeader eyebrow="Programme · run of show" title="Co-created schedule" lede="Anyone can propose a session. Stewards accept and place what the community backs into the days." />
      <ProgrammeTabs active="/programme/schedule" />
      <Section>
        <Card className="mb-8 flex flex-wrap items-center gap-3">
          <span className="eyebrow">Event date</span>
          <span>{date?.value ?? "To be decided"}</span>
          {date ? <StatusBadge status={date.status} /> : null}
          <span className="text-sm text-ivory-mute">Days are shown relative to the event (Day 1, Day 2…).</span>
        </Card>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((d) => {
            const items = scheduled.filter((s) => s.day === d);
            return (
              <div key={d} className="rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                <h2 className="display mb-3 text-3xl">Day {d}</h2>
                {items.length === 0 ? <p className="text-sm text-ivory-mute">Nothing scheduled yet.</p> : (
                  <ol className="grid gap-2">
                    {items.map((s) => (
                      <li key={s.id} className="rounded-[var(--radius-sm)] bg-ink-2 p-3">
                        <p className="font-mono text-xs text-signal">{s.startTime}{s.endTime ? `–${s.endTime}` : ""}{s.room ? ` · ${s.room}` : ""}</p>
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
          <Card className="h-fit">
            <h2 className="display mb-4 text-2xl">Propose a session</h2>
            {user ? (
              <ActionForm action={proposeSession} submitLabel="Propose session" pendingLabel="Proposing…">
                <Field label="Title" htmlFor="p-title"><Input id="p-title" name="title" required /></Field>
                <Field label="Kind" htmlFor="p-kind">
                  <Select id="p-kind" name="kind" defaultValue="talk">{SESSION_KINDS.map((k) => <option key={k} value={k}>{humanize(k)}</option>)}</Select>
                </Field>
                <Field label="Description" htmlFor="p-desc"><Textarea id="p-desc" name="description" required rows={4} /></Field>
                <Field label="Host" htmlFor="p-host" hint="Defaults to your name"><Input id="p-host" name="hostName" /></Field>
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
