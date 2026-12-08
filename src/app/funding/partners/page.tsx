import { Badge, Card, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ActionForm } from "@/components/resources/action-form";
import { StatusForm } from "@/components/resources/status-form";
import { ResourcesHeader, SignInHint } from "@/components/resources/resources-header";
import { getUpvotes } from "@/lib/engagement";
import { getPartners, PARTNER_KINDS, PARTNER_STATUSES } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { addPartner, setPartnerStatus } from "../actions";

export const metadata = { title: "Partners" };
const PATH = "/funding/partners";

export default async function PartnersPage() {
  const [user, all] = await Promise.all([getCurrentUser(), getPartners()]);
  const steward = isSteward(user);
  const committed = all.filter((p) => p.status === "committed");
  const votes = await getUpvotes("partner", all.map((p) => p.id), user?.id);

  return (
    <main>
      <ResourcesHeader
        active={PATH}
        title="Partners"
        lede="Organisations that make this possible. Only partners who have actually committed are listed as partners; everything else is an open pipeline."
      />

      <Section title="Committed partners" eyebrow={`${committed.length} committed`}>
        {committed.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-[var(--radius)] border border-dashed border-line-strong px-6 py-12 text-center">
            <p className="display text-2xl">No partners committed yet — introduce one</p>
            <p className="max-w-md text-sm text-ivory-dim">
              Know a foundation, company, university or community that shares the mission? Add them to the pipeline below and an organiser will follow up.
            </p>
            <a href="#introduce" className="text-sm text-signal hover:underline">
              Introduce a partner ↓
            </a>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {committed.map((p) => (
              <Card key={p.id} className="grid gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="display text-2xl">{p.name}</h3>
                  <Badge tone="cyan">{humanize(p.kind)}</Badge>
                </div>
                {p.contribution ? <p className="text-sm text-ivory-dim">{p.contribution}</p> : null}
                {p.website ? (
                  <a href={p.website} target="_blank" rel="noreferrer" className="text-sm text-signal hover:underline">
                    {p.website.replace(/^https?:\/\//, "")}
                  </a>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </Section>

      {user ? (
        <Section title="Pipeline" eyebrow="Members only">
          <div className="-mx-4 overflow-x-auto px-4 pb-2">
            <div className="grid min-w-[900px] grid-cols-5 gap-3">
              {PARTNER_STATUSES.map((s) => {
                const col = all.filter((p) => p.status === s);
                return (
                  <div key={s} className="grid content-start gap-3 rounded-[var(--radius)] bg-ink-1 p-3 ring-1 ring-inset ring-line">
                    <div className="flex items-center justify-between">
                      <StatusBadge status={s} />
                      <span className="font-mono text-xs text-ivory-mute">{col.length}</span>
                    </div>
                    {col.length === 0 ? <p className="text-xs text-ivory-mute">Empty</p> : null}
                    {col.map((p) => (
                      <div key={p.id} className="grid gap-2 rounded-[var(--radius-sm)] bg-ink-2 p-3 ring-1 ring-inset ring-line">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium leading-tight">{p.name}</p>
                          <UpvoteButton targetType="partner" targetId={p.id} count={votes.counts.get(p.id) ?? 0} upvoted={votes.mine.has(p.id)} signedIn path={PATH} className="min-w-10 py-1" />
                        </div>
                        <Badge tone="muted">{humanize(p.kind)}</Badge>
                        {p.contribution ? <p className="text-xs text-ivory-dim">Could bring: {p.contribution}</p> : null}
                        {p.description ? <p className="text-xs text-ivory-mute">{p.description}</p> : null}
                        {p.website ? (
                          <a href={p.website} target="_blank" rel="noreferrer" className="truncate text-xs text-signal hover:underline">
                            {p.website.replace(/^https?:\/\//, "")}
                          </a>
                        ) : null}
                        {steward ? <StatusForm action={setPartnerStatus} id={p.id} current={p.status} options={PARTNER_STATUSES} /> : null}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </Section>
      ) : null}

      <Section id="introduce" title="Introduce a partner">
        <Card>
          {user ? (
            <ActionForm action={addPartner} submitLabel="Add as prospect">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Organisation" htmlFor="p-name" className="sm:col-span-2">
                  <Input id="p-name" name="name" required />
                </Field>
                <Field label="Kind" htmlFor="p-kind">
                  <Select id="p-kind" name="kind" defaultValue="foundation">
                    {PARTNER_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {humanize(k)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Website" htmlFor="p-web">
                <Input id="p-web" name="website" type="url" placeholder="https://" />
              </Field>
              <Field label="What could they bring?" htmlFor="p-contr">
                <Textarea id="p-contr" name="contribution" rows={2} placeholder="Funding, space, expertise, reach…" />
              </Field>
              <Field label="Why them / how do you know them?" htmlFor="p-desc">
                <Textarea id="p-desc" name="description" rows={2} />
              </Field>
            </ActionForm>
          ) : (
            <SignInHint next={PATH} what="see the pipeline and introduce a partner" />
          )}
        </Card>
      </Section>
    </main>
  );
}
