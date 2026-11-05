import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/organise/action-form";
import { createEvent } from "../actions";
import { getEvents, getWorkstreams } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Calendar" };

const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

export default async function CalendarPage() {
  const [viewer, events, streams] = await Promise.all([getCurrentUser(), getEvents(), getWorkstreams()]);
  const months = new Map<string, typeof events>();
  for (const e of events) {
    const d = new Date(e.startsAt);
    const key = Number.isNaN(d.getTime()) ? "Undated" : monthFmt.format(d);
    months.set(key, [...(months.get(key) ?? []), e]);
  }

  return (
    <>
      <PageHeader eyebrow="Organise · Calendar" title="Meetings & working sessions" lede="Calls, site visits and working sessions in the run-up. Anyone can join; anyone can schedule." />
      <div className="wrap grid gap-10 py-12 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-10">
          {months.size ? (
            [...months].map(([month, list]) => (
              <section key={month}>
                <h2 className="eyebrow mb-3">{month}</h2>
                <ul className="grid gap-3">
                  {list.map((e) => (
                    <li key={e.id} className="rounded-[var(--radius)] bg-ink-1 p-4 ring-1 ring-inset ring-line">
                      <p className="font-mono text-xs text-signal">
                        {formatDateTime(e.startsAt)}
                        {e.endsAt ? ` – ${formatDateTime(e.endsAt)}` : ""}
                      </p>
                      <p className="mt-1 font-medium">{e.title}</p>
                      {e.description ? <p className="mt-1 text-sm text-ivory-dim">{e.description}</p> : null}
                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-ivory-mute">
                        {e.location ? <span>{e.location}</span> : null}
                        {e.wsSlug ? <Link href={`/organise/${e.wsSlug}`} className="hover:text-ivory">{e.wsTitle}</Link> : null}
                        {e.link ? <a href={e.link} target="_blank" rel="noreferrer" className="text-signal hover:underline">Join link ↗</a> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <EmptyState title="Nothing scheduled yet" body="Put the first call on the calendar so people can show up." />
          )}
        </div>
        <div>
          {viewer ? (
            <Card>
              <h2 className="display mb-4 text-2xl">Schedule something</h2>
              <ActionForm action={createEvent} submitLabel="Add to calendar" pendingLabel="Adding…">
                <Field label="Title" htmlFor="e-title">
                  <Input id="e-title" name="title" required minLength={3} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Starts" htmlFor="e-start">
                    <Input id="e-start" name="startsAt" type="datetime-local" required />
                  </Field>
                  <Field label="Ends" htmlFor="e-end">
                    <Input id="e-end" name="endsAt" type="datetime-local" />
                  </Field>
                </div>
                <Field label="Location" htmlFor="e-loc">
                  <Input id="e-loc" name="location" placeholder="Online, or an address" />
                </Field>
                <Field label="Link" htmlFor="e-link">
                  <Input id="e-link" name="link" type="url" placeholder="https://" />
                </Field>
                <Field label="Workstream" htmlFor="e-ws">
                  <Select id="e-ws" name="workstreamId" defaultValue="">
                    <option value="">Cross-cutting</option>
                    {streams.map((w) => (
                      <option key={w.id} value={w.id}>{w.title}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Description" htmlFor="e-desc">
                  <Textarea id="e-desc" name="description" rows={3} />
                </Field>
              </ActionForm>
            </Card>
          ) : (
            <EmptyState title="Bring people together" body="Sign in to schedule a meeting." action={<Link href="/login?next=/organise/calendar" className="text-signal underline">Sign in</Link>} />
          )}
        </div>
      </div>
    </>
  );
}
