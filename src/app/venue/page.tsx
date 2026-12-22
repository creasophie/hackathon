import { Badge, Card, EmptyState, LinkButton, MembersOnly, PageHeader, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Discussion } from "@/components/engagement/discussion";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ActionForm } from "@/components/resources/action-form";
import { StatusForm } from "@/components/resources/status-form";
import { SignInHint } from "@/components/resources/resources-header";
import { getKeyDecisionMap } from "@/lib/key-decisions";
import { getUpvotes } from "@/lib/engagement";
import { getRequirements, getVenues, REQUIREMENT_CATEGORIES, REQUIREMENT_STATUSES, VENUE_STATUSES } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { euro, humanize } from "@/lib/utils";
import { addRequirement, addVenue, claimRequirement, setRequirementStatus, setVenueStatus, updateVenue } from "../funding/actions";

export const metadata = { title: "Venue" };
const PATH = "/venue";

export default async function VenuePage() {
  const user = await getCurrentUser();
  // Venue details are for members only.
  if (!user) return <MembersOnly eyebrow="Venue" title="Where we gather" next={PATH} />;
  const [venues, reqs, kd] = await Promise.all([getVenues(), getRequirements(), getKeyDecisionMap()]);
  const steward = isSteward(user);
  const votes = await getUpvotes("venue", venues.map((v) => v.id), user?.id);
  const venueKd = kd.venue;
  const done = reqs.filter((r) => r.r.status === "arranged" || r.r.status === "not_needed").length;

  const featured = venues.find((v) => v.status === "confirmed") ?? venues.find((v) => v.isPreferred) ?? null;
  const others = venues.filter((v) => v.id !== featured?.id);

  return (
    <main>
      <PageHeader sketch="t_globe"
        eyebrow="Venue"
        title={featured ? featured.name : "Where we gather"}
        lede={
          <>
            {featured ? [featured.address, featured.city].filter(Boolean).join(", ") : "The venue is still being decided."}{" "}
            {venueKd ? (
              <span className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="eyebrow">Key decision</span> {venueKd.value} <StatusBadge status={venueKd.status} />
              </span>
            ) : null}
          </>
        }
        actions={<LinkButton href="#requirements" variant="secondary">Production checklist</LinkButton>}
      />

      {featured ? (
        <Section>
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <div className="grid content-start gap-5">
              {featured.description ? <p className="whitespace-pre-line text-lg leading-relaxed text-ivory-dim">{featured.description}</p> : null}
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="eyebrow">Status</dt>
                  <dd className="mt-1"><StatusBadge status={featured.status} /></dd>
                </div>
                <div>
                  <dt className="eyebrow">Capacity</dt>
                  <dd className="mt-1">{featured.capacity ? `~${featured.capacity} people` : "To be confirmed"}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Website</dt>
                  <dd className="mt-1">{featured.website ? <a href={featured.website} target="_blank" rel="noreferrer" className="text-signal underline">Visit ↗</a> : "—"}</dd>
                </div>
              </dl>
              {featured.pros || featured.cons ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {featured.pros ? <div><p className="eyebrow text-lime">Why this place</p><p className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{featured.pros}</p></div> : null}
                  {featured.cons ? <div><p className="eyebrow text-signal">Open questions</p><p className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{featured.cons}</p></div> : null}
                </div>
              ) : null}
            </div>
            {steward ? (
              <Card className="h-fit">
                <details>
                  <summary className="cursor-pointer text-sm font-medium">Edit venue details</summary>
                  <div className="mt-4">
                    <ActionForm action={updateVenue} submitLabel="Save details" reset={false}>
                      <input type="hidden" name="id" value={featured.id} />
                      <VenueInputs v={featured} prefix="e" />
                    </ActionForm>
                  </div>
                </details>
                <div className="mt-4 border-t border-line pt-4">
                  <p className="eyebrow mb-2">Status</p>
                  <StatusForm action={setVenueStatus} id={featured.id} current={featured.status} options={VENUE_STATUSES} />
                </div>
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}

      <Section title={featured ? "Other candidates" : "Candidate venues"} eyebrow={`${others.length} candidate${others.length === 1 ? "" : "s"}`}>
        {others.length === 0 ? (
          <EmptyState title={featured ? "No other candidates" : "No candidate venues yet"} body="Know a space that would suit this group? Suggest it below." />
        ) : (
          <div className="grid gap-6">
            {others.map((v) => (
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
                  {steward ? (
                    <details className="w-full">
                      <summary className="cursor-pointer text-sm text-ivory-dim hover:text-ivory">Edit details</summary>
                      <div className="mt-4">
                        <ActionForm action={updateVenue} submitLabel="Save details" reset={false}>
                          <input type="hidden" name="id" value={v.id} />
                          <VenueInputs v={v} prefix={`v${v.id.slice(0, 6)}`} />
                        </ActionForm>
                      </div>
                    </details>
                  ) : null}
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

type VenueRow = Awaited<ReturnType<typeof getVenues>>[number];

function VenueInputs({ v, prefix }: { v: VenueRow; prefix: string }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={`${prefix}-name`}><Input id={`${prefix}-name`} name="name" required defaultValue={v.name} /></Field>
        <Field label="City" htmlFor={`${prefix}-city`}><Input id={`${prefix}-city`} name="city" required defaultValue={v.city} /></Field>
        <Field label="Address" htmlFor={`${prefix}-addr`}><Input id={`${prefix}-addr`} name="address" defaultValue={v.address ?? ""} /></Field>
        <Field label="Website" htmlFor={`${prefix}-web`}><Input id={`${prefix}-web`} name="website" type="url" defaultValue={v.website ?? ""} /></Field>
        <Field label="Capacity" htmlFor={`${prefix}-cap`}><Input id={`${prefix}-cap`} name="capacity" inputMode="numeric" defaultValue={v.capacity ?? ""} /></Field>
        <Field label="Cost estimate (€)" htmlFor={`${prefix}-cost`}><Input id={`${prefix}-cost`} name="costEstimate" inputMode="numeric" defaultValue={v.costEstimate ?? ""} /></Field>
      </div>
      <Field label="Description & practical information" htmlFor={`${prefix}-desc`}><Textarea id={`${prefix}-desc`} name="description" rows={4} defaultValue={v.description ?? ""} /></Field>
      <Field label="Why this place" htmlFor={`${prefix}-pros`}><Textarea id={`${prefix}-pros`} name="pros" rows={2} defaultValue={v.pros ?? ""} /></Field>
      <Field label="Open questions" htmlFor={`${prefix}-cons`}><Textarea id={`${prefix}-cons`} name="cons" rows={2} defaultValue={v.cons ?? ""} /></Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isPreferred" defaultChecked={v.isPreferred} className="size-4 accent-[var(--signal)]" /> Preferred venue (shown first)
      </label>
    </>
  );
}
