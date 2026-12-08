import { Badge, Card, EmptyState, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/resources/action-form";
import { StatusForm } from "@/components/resources/status-form";
import { ResourcesHeader, SignInHint } from "@/components/resources/resources-header";
import { CONTRIBUTION_KINDS, CONTRIBUTION_STATUSES, getContributions } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { euro, humanize, timeAgo } from "@/lib/utils";
import { offerContribution, setContributionStatus } from "../actions";

export const metadata = { title: "Contribute" };
const PATH = "/funding/contribute";

const KIND_LABEL: Record<string, string> = {
  money: "Money pledge",
  in_kind: "In kind",
  time: "Time",
  expertise: "Expertise",
  network: "Network / introductions",
  space: "Space",
};

export default async function ContributePage() {
  const [user, list] = await Promise.all([getCurrentUser(), getContributions()]);
  const steward = isSteward(user);

  return (
    <main>
      <ResourcesHeader
        active={PATH}
        title="Offer a contribution"
        lede="Time, skills, space, introductions, things or money — every offer is visible and followed up by a person."
      />
      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <Card>
            <p className="mb-4 rounded-[var(--radius-sm)] bg-signal/10 px-4 py-3 text-sm text-ivory ring-1 ring-inset ring-signal/30">
              <strong>No money is collected on this platform.</strong> Pledges are only an intention; an organiser follows up with you personally to agree how and
              whether it is used.
            </p>
            {user ? (
              <ActionForm action={offerContribution} submitLabel="Offer contribution" pendingLabel="Sending…">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Kind" htmlFor="c-kind">
                    <Select id="c-kind" name="kind" defaultValue="time">
                      {CONTRIBUTION_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {KIND_LABEL[k]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Estimated value (€, optional)" htmlFor="c-val">
                    <Input id="c-val" name="valueEstimate" inputMode="numeric" />
                  </Field>
                </div>
                <Field label="Title" htmlFor="c-title">
                  <Input id="c-title" name="title" required placeholder="e.g. Two days of sound engineering" />
                </Field>
                <Field label="Description" htmlFor="c-desc">
                  <Textarea id="c-desc" name="description" rows={3} />
                </Field>
                <Field label="On behalf of an organisation? (optional)" htmlFor="c-org">
                  <Input id="c-org" name="contributorName" />
                </Field>
              </ActionForm>
            ) : (
              <SignInHint next={PATH} what="offer a contribution" />
            )}
          </Card>

          <div className="grid content-start gap-3">
            <p className="eyebrow">{list.length} offers</p>
            {list.length === 0 ? <EmptyState title="No offers yet" body="Be the first to offer something — even an hour helps." /> : null}
            {list.map(({ c, userName, userHandle }) => (
              <Card key={c.id} className="grid gap-2 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="cyan">{KIND_LABEL[c.kind] ?? humanize(c.kind)}</Badge>
                  <StatusBadge status={c.status} />
                  {c.valueEstimate != null ? <span className="font-mono text-xs text-ivory-mute">~{euro(c.valueEstimate)}</span> : null}
                </div>
                <p className="font-medium">{c.title}</p>
                {c.description ? <p className="text-sm text-ivory-dim">{c.description}</p> : null}
                <p className="text-xs text-ivory-mute">
                  {userName ? <a href={`/people/${userHandle}`} className="hover:text-signal">{userName}</a> : "Someone"}
                  {c.contributorName ? ` for ${c.contributorName}` : ""} · {timeAgo(c.createdAt)}
                </p>
                {steward ? <StatusForm action={setContributionStatus} id={c.id} current={c.status} options={CONTRIBUTION_STATUSES} /> : null}
              </Card>
            ))}
          </div>
        </div>
      </Section>
    </main>
  );
}
