import Link from "next/link";
import { Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/organise/action-form";
import { createMilestone, setMilestoneStatus } from "../actions";
import { getMilestones, getWorkstreams, MILESTONE_STATUSES } from "@/lib/organise";
import { getCurrentUser, isSteward } from "@/lib/session";
import { formatDate, humanize } from "@/lib/utils";

export const metadata = { title: "Milestones" };

export default async function MilestonesPage() {
  const [viewer, milestones, streams] = await Promise.all([getCurrentUser(), getMilestones(), getWorkstreams()]);
  const steward = isSteward(viewer);

  return (
    <>
      <PageHeader eyebrow="Organise · Milestones" title="The road to January" lede="Target dates we are working towards. Targets, not promises: organisers update their status as reality unfolds." />
      <div className="wrap grid gap-10 py-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          {milestones.length ? (
            <ol className="relative grid gap-6 border-l border-line pl-7">
              {milestones.map((m) => (
                <li key={m.id} className="relative">
                  <span className="absolute -left-[2.1rem] top-1.5 size-3.5 rounded-full ring-4 ring-ink" style={{ background: m.status === "done" ? "var(--lime)" : (m.wsAccent ?? "var(--signal)") }} />
                  <p className="font-mono text-xs text-ivory-mute">{formatDate(m.dueDate)}</p>
                  <p className="display text-2xl">{m.title}</p>
                  {m.description ? <p className="mt-1 text-sm text-ivory-dim">{m.description}</p> : null}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ivory-mute">
                    <StatusBadge status={m.status} />
                    {m.wsSlug ? <Link href={`/organise/${m.wsSlug}`} className="hover:text-ivory">{m.wsTitle}</Link> : null}
                  </div>
                  {steward ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {MILESTONE_STATUSES.filter((s) => s !== m.status).map((s) => (
                        <form key={s} action={setMilestoneStatus}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="status" value={s} />
                          <button type="submit" className="rounded-full px-2.5 py-1 font-mono text-[0.68rem] uppercase tracking-wider text-ivory-dim ring-1 ring-inset ring-line hover:text-ivory">
                            Mark {humanize(s)}
                          </button>
                        </form>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No milestones yet" body="Add the first target date for your workstream." />
          )}
        </div>
        <div>
          {viewer ? (
            <Card>
              <h2 className="display mb-4 text-2xl">Add a milestone</h2>
              <ActionForm action={createMilestone} submitLabel="Add milestone" pendingLabel="Adding…">
                <Field label="Title" htmlFor="m-title">
                  <Input id="m-title" name="title" required minLength={3} />
                </Field>
                <Field label="Target date" htmlFor="m-date">
                  <Input id="m-date" name="dueDate" type="date" required />
                </Field>
                <Field label="Workstream" htmlFor="m-ws">
                  <Select id="m-ws" name="workstreamId" defaultValue="">
                    <option value="">Cross-cutting</option>
                    {streams.map((w) => (
                      <option key={w.id} value={w.id}>{w.title}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Description" htmlFor="m-desc">
                  <Textarea id="m-desc" name="description" rows={3} />
                </Field>
              </ActionForm>
            </Card>
          ) : (
            <EmptyState title="Help set the pace" body="Sign in to propose milestones." action={<Link href="/login?next=/organise/milestones" className="text-signal underline">Sign in</Link>} />
          )}
        </div>
      </div>
    </>
  );
}
