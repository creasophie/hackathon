import { Badge, Card, EmptyState, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ActionForm } from "@/components/resources/action-form";
import { StatusForm } from "@/components/resources/status-form";
import { ResourcesHeader, SignInHint } from "@/components/resources/resources-header";
import { getUpvotes } from "@/lib/engagement";
import { BOUNTY_STATUSES, getBounties, getChallengeOptions } from "@/lib/resources";
import { getCurrentUser, isSteward } from "@/lib/session";
import { euro } from "@/lib/utils";
import { proposeBounty, setBountyStatus } from "../actions";

export const metadata = { title: "Bounties & prizes" };
const PATH = "/funding/bounties";

export default async function BountiesPage() {
  const [user, list, challenges] = await Promise.all([getCurrentUser(), getBounties(), getChallengeOptions()]);
  const steward = isSteward(user);
  const votes = await getUpvotes("bounty", list.map((b) => b.b.id), user?.id);
  const sorted = [...list].sort((a, b) => (votes.counts.get(b.b.id) ?? 0) - (votes.counts.get(a.b.id) ?? 0));

  return (
    <main>
      <ResourcesHeader
        active={PATH}
        title="Prize ideas"
        lede="Ideas for rewards for concrete outcomes. Whether there will be prizes, a jury or a vote is still an open question: nothing here is promised until a sponsor commits and the organisers decide."
      />
      <Section>
        <p className="mb-6 max-w-3xl rounded-[var(--radius-sm)] bg-violet/8 px-4 py-3 text-sm ring-1 ring-inset ring-violet/25">
          <strong>Exploratory.</strong> Prize money and jury composition were discussed but not decided. Use this page to collect ideas, not to announce prizes.
        </p>
        {sorted.length === 0 ? (
          <EmptyState title="No bounties proposed yet" body="Propose a reward for an outcome that matters — a sponsor can then fund it." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {sorted.map(({ b, challengeTitle, challengeSlug }) => (
              <Card key={b.id} className="grid gap-3">
                <div className="flex items-start gap-3">
                  <UpvoteButton targetType="bounty" targetId={b.id} count={votes.counts.get(b.id) ?? 0} upvoted={votes.mine.has(b.id)} signedIn={!!user} path={PATH} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={b.kind === "prize" ? "violet" : "cyan"}>{b.kind}</Badge>
                      <StatusBadge status={b.status} />
                    </div>
                    <h3 className="display mt-2 text-2xl">{b.title}</h3>
                  </div>
                  <p className="display text-3xl text-signal">{euro(b.amount)}</p>
                </div>
                <p className="text-sm text-ivory-dim">{b.description}</p>
                <div>
                  <p className="eyebrow">Criteria</p>
                  <p className="mt-1 whitespace-pre-line text-sm">{b.criteria}</p>
                </div>
                <p className="text-xs text-ivory-mute">
                  Sponsor: {b.sponsorName ?? "not yet found"}
                  {challengeTitle ? (
                    <>
                      {" · "}Challenge: <a href={`/programme/challenges/${challengeSlug}`} className="hover:text-signal">{challengeTitle}</a>
                    </>
                  ) : null}
                </p>
                {steward ? <StatusForm action={setBountyStatus} id={b.id} current={b.status} options={BOUNTY_STATUSES} /> : null}
              </Card>
            ))}
          </div>
        )}
      </Section>
      <Section title="Propose a bounty or prize" className="pt-0">
        <Card>
          {user ? (
            <ActionForm action={proposeBounty} submitLabel="Propose">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Title" htmlFor="b-title" className="sm:col-span-2">
                  <Input id="b-title" name="title" required />
                </Field>
                <Field label="Kind" htmlFor="b-kind">
                  <Select id="b-kind" name="kind" defaultValue="bounty">
                    <option value="bounty">Bounty</option>
                    <option value="prize">Prize</option>
                  </Select>
                </Field>
              </div>
              <Field label="Description" htmlFor="b-desc">
                <Textarea id="b-desc" name="description" rows={3} required />
              </Field>
              <Field label="Criteria — how do we know it’s achieved?" htmlFor="b-crit">
                <Textarea id="b-crit" name="criteria" rows={3} required />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Amount (€)" htmlFor="b-amt">
                  <Input id="b-amt" name="amount" inputMode="numeric" required />
                </Field>
                <Field label="Sponsor (if known)" htmlFor="b-sp">
                  <Input id="b-sp" name="sponsorName" />
                </Field>
                <Field label="Linked challenge" htmlFor="b-ch">
                  <Select id="b-ch" name="challengeId" defaultValue="">
                    <option value="">None</option>
                    {challenges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </ActionForm>
          ) : (
            <SignInHint next={PATH} what="propose a bounty" />
          )}
        </Card>
      </Section>
    </main>
  );
}
