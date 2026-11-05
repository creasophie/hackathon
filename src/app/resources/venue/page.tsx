import { Badge, Card, EmptyState, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Discussion } from "@/components/engagement/discussion";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ActionForm } from "@/components/resources/action-form";
import { StatusForm } from "@/components/resources/status-form";
import { ResourcesHeader, SignInHint } from "@/components/resources/resources-header";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getUpvotes } from "@/lib/engagement";
import { getRequirements, getVenues, REQUIREMENT_CATEGORIES, REQUIREMENT_STATUSES, VENUE_STATUSES } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { euro, humanize } from "@/lib/utils";
import { addRequirement, addVenue, claimRequirement, setRequirementStatus, setVenueStatus } from "../actions";

export const metadata = { title: "Venue & production" };
const PATH = "/resources/venue";

export default async function VenuePage() {
  const [user, venues, reqs, kd] = await Promise.all([getCurrentUser(), getVenues(), getRequirements(), getKeyDecisionMap()]);
  const steward = isSteward(user);
  const votes = await getUpvotes("venue", venues.map((v) => v.id), user?.id);
  const venueKd = kd.venue;
  const done = reqs.filter((r) => r.r.status === "arranged" || r.r.status === "not_needed").length;

  return (
    <main>
      <ResourcesHeader
        active={PATH}
        title="Venue & production"
        lede={
          <>
            Key decision: <span className="text-ivory">{venueKd?.value ?? "venue not decided"}</span>{" "}
            {venueKd ? <StatusBadge status={venueKd.status} /> : null}. Candidates below are compared openly — vote, discuss, suggest alternatives.
          </>
        }
      />

      <Section title="Candidate venues" eyebrow={`${venues.length} candidates`}>
        {venues.length === 0 ? (
          <EmptyState title="No candidate venues yet" body="Know a space that could hold hundreds of builders? Suggest it below." />
        ) : (
          <div className="grid gap-6">
            {venues.map((v) => (
              <Card key={v.id} className="grid gap-5">
                <div className="flex flex-wrap items-start gap-4">
                  <UpvoteButton targetType="venue" targetId={v.id} count={votes.counts.get(v.id) ?? 0} upvoted={votes.mine.has(v.id)} signedIn={!!user} path={PATH} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="display text-3xl">{v.name}</h3>
                      <StatusBadge status={v.status} />
                      {v.isPreferred ? <Badge tone="signal">Preferred candidate</Badge> : null}
                    </div>
                    <p className="mt-1 text-sm text-ivory-dim">
                      {[v.address, v.city].filter(Boolean).join(", ")}
                      {v.website ? (
                        <>
                          {" · "}
                          <a href={v.website} target="_blank" rel="noreferrer" className="text-signal hover:underline">
                            website
                          </a>
                        </>
                      ) : null}
                    </p>
                    {v.description ? <p className="mt-3 text-[0.95rem] leading-relaxed text-ivory-dim">{v.description}</p> : null}
                  </div>
                  {steward ? <StatusForm action={setVenueStatus} id={v.id} current={v.status} options={VENUE_STATUSES} /> : null}
                </div>
                <dl className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <dt className="eyebrow">Capacity</dt>
                    <dd className="mt-1">{v.capacity ? `~${v.capacity}` : "Unknown"}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow">Cost estimate</dt>
                    <dd className="mt-1">{v.costEstimate != null ? euro(v.costEstimate) : "Unknown — to be quoted"}</dd>
                  </div>
                  <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
                    <div>
                      <dt className="eyebrow text-lime">Pros</dt>
                      <dd className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{v.pros ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="eyebrow text-signal">Cons / open questions</dt>
                      <dd className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{v.cons ?? "—"}</dd>
                    </div>
                  </div>
                </dl>
                <details className="border-t border-line pt-4">
                  <summary className="cursor-pointer text-sm text-ivory-dim hover:text-ivory">Discuss this venue</summary>
                  <div className="mt-4">
                    <Discussion targetType="venue" targetId={v.id} path={PATH} />
                  </div>
                </details>
              </Card>
            ))}
          </div>
        )}

        <Card className="mt-8">
          <h3 className="display mb-4 text-2xl">Suggest a candidate venue</h3>
          {user ? (
            <ActionForm action={addVenue} submitLabel="Add candidate">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="v-name">
                  <Input id="v-name" name="name" required />
                </Field>
                <Field label="City" htmlFor="v-city">
                  <Input id="v-city" name="city" required defaultValue="Amsterdam" />
                </Field>
                <Field label="Address" htmlFor="v-addr">
                  <Input id="v-addr" name="address" />
                </Field>
                <Field label="Website" htmlFor="v-web">
                  <Input id="v-web" name="website" type="url" placeholder="https://" />
                </Field>
                <Field label="Capacity (people)" htmlFor="v-cap">
                  <Input id="v-cap" name="capacity" inputMode="numeric" />
                </Field>
                <Field label="Cost estimate (€)" htmlFor="v-cost">
                  <Input id="v-cost" name="costEstimate" inputMode="numeric" />
                </Field>
              </div>
              <Field label="Description" htmlFor="v-desc">
                <Textarea id="v-desc" name="description" rows={3} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Pros" htmlFor="v-pros">
                  <Textarea id="v-pros" name="pros" rows={3} />
                </Field>
                <Field label="Cons / open questions" htmlFor="v-cons">
                  <Textarea id="v-cons" name="cons" rows={3} />
                </Field>
              </div>
            </ActionForm>
          ) : (
            <SignInHint next={PATH} what="suggest a venue" />
          )}
        </Card>
      </Section>

      <Section id="requirements" title="Production checklist" eyebrow={`${done}/${reqs.length} arranged or not needed`}>
        {reqs.length === 0 ? <EmptyState title="Nothing on the checklist yet" body="Add the first thing we need to arrange." /> : null}
        <div className="grid gap-6">
          {REQUIREMENT_CATEGORIES.filter((c) => reqs.some((r) => r.r.category === c)).map((cat) => (
            <div key={cat}>
              <p className="eyebrow mb-2">{humanize(cat)}</p>
              <ul className="divide-y divide-line rounded-[var(--radius)] ring-1 ring-inset ring-line">
                {reqs
                  .filter((r) => r.r.category === cat)
                  .map(({ r, ownerName, ownerHandle }) => {
                    const mine = user && r.ownerId === user.id;
                    return (
                      <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{r.title}</p>
                          {r.notes ? <p className="text-sm text-ivory-mute">{r.notes}</p> : null}
                          <p className="mt-1 text-xs text-ivory-mute">
                            {ownerName ? (
                              <>
                                Owner: <a href={`/people/${ownerHandle}`} className="text-ivory hover:text-signal">{ownerName}</a>
                              </>
                            ) : (
                              "No owner yet"
                            )}
                          </p>
                        </div>
                        <StatusBadge status={r.status} />
                        {user && !r.ownerId ? (
                          <form action={claimRequirement}>
                            <input type="hidden" name="id" value={r.id} />
                            <button className="h-8 rounded-full bg-signal px-3 text-xs font-medium text-ink hover:bg-ivory">I&apos;ll take this</button>
                          </form>
                        ) : null}
                        {user && (mine || steward) && r.ownerId ? (
                          <form action={claimRequirement}>
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="release" value="1" />
                            <button className="h-8 rounded-full px-3 text-xs text-ivory-mute hover:text-ivory">Release</button>
                          </form>
                        ) : null}
                        {user && (mine || steward) ? <StatusForm action={setRequirementStatus} id={r.id} current={r.status} options={REQUIREMENT_STATUSES} /> : null}
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </div>
        <Card className="mt-8">
          <h3 className="display mb-4 text-2xl">Add a requirement</h3>
          {user ? (
            <ActionForm action={addRequirement} submitLabel="Add to checklist">
              <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                <Field label="Category" htmlFor="r-cat">
                  <Select id="r-cat" name="category" defaultValue="production">
                    {REQUIREMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {humanize(c)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="What do we need?" htmlFor="r-title">
                  <Input id="r-title" name="title" required />
                </Field>
              </div>
              <Field label="Notes" htmlFor="r-notes">
                <Textarea id="r-notes" name="notes" rows={2} />
              </Field>
            </ActionForm>
          ) : (
            <SignInHint next={PATH} what="add or claim requirements" />
          )}
        </Card>
      </Section>
    </main>
  );
}
