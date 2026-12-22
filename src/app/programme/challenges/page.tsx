import Link from "next/link";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Section, StatusBadge, MembersOnly } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ActionForm } from "@/components/programme/action-form";
import { getChallenges, getThemes } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { submitChallenge } from "../actions";

export const metadata = { title: "Challenges · Programme" };

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ theme?: string }> }) {
  if (!(await getCurrentUser())) return <MembersOnly eyebrow="Programme" title="Challenges" next="/programme/challenges" />;
  const { theme: preTheme } = await searchParams;
  const [user, rows, themes] = await Promise.all([getCurrentUser(), getChallenges(), getThemes()]);
  const votes = await getUpvotes("challenge", rows.map((r) => r.challenge.id), user?.id);
  const sorted = [...rows].sort((a, b) => (votes.counts.get(b.challenge.id) ?? 0) - (votes.counts.get(a.challenge.id) ?? 0));

  return (
    <>
      <PageHeader eyebrow="Programme · challenges" title="Challenges" lede="Concrete “How might we…” questions brought by peacebuilders, researchers and organisations. Teams form around them." />
      <ProgrammeTabs active="/programme/challenges" />
      <Section>
        {sorted.length === 0 ? (
          <EmptyState title="No challenges yet" body="Submit the first one below." />
        ) : (
          <ul className="grid gap-3">
            {sorted.map(({ challenge: c, theme }) => (
              <li key={c.id}>
                <Card className="flex gap-4">
                  <UpvoteButton targetType="challenge" targetId={c.id} count={votes.counts.get(c.id) ?? 0} upvoted={votes.mine.has(c.id)} signedIn={!!user} path="/programme/challenges" className="h-fit" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={c.status} />
                      {theme ? <Link href={`/themes/${theme.slug}`} className="eyebrow hover:text-signal">{theme.title}</Link> : null}
                    </div>
                    <h3 className="mt-2 text-lg font-medium">
                      <Link href={`/programme/challenges/${c.slug}`} className="hover:text-signal">{c.title}</Link>
                    </h3>
                    <p className="mt-1 text-sm text-ivory-dim">{c.question}</p>
                    {c.skillsNeeded.length ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">{c.skillsNeeded.map((s) => <Badge key={s} tone="muted">{s}</Badge>)}</div>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section id="submit" eyebrow="Bring a question" title="Submit a challenge">
        <Card className="max-w-2xl">
          {user ? (
            <ActionForm action={submitChallenge} submitLabel="Submit challenge" pendingLabel="Submitting…">
              <Field label="Title" htmlFor="c-title"><Input id="c-title" name="title" required maxLength={140} /></Field>
              <Field label="How might we…" htmlFor="c-q" hint="The concrete question teams will work on."><Input id="c-q" name="question" required defaultValue="How might we " /></Field>
              <Field label="Description" htmlFor="c-desc"><Textarea id="c-desc" name="description" required rows={5} placeholder="Context, who is affected, what has been tried" /></Field>
              <Field label="Theme" htmlFor="c-theme">
                <Select id="c-theme" name="themeId" defaultValue={preTheme ?? ""}>
                  <option value="">No theme yet</option>
                  {themes.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </Select>
              </Field>
              <Field label="Skills needed" htmlFor="c-skills" hint="Comma separated, e.g. data science, design, conflict analysis"><Input id="c-skills" name="skills" /></Field>
              <Field label="Owner organisation" htmlFor="c-owner" hint="Who brings this question?"><Input id="c-owner" name="ownerName" /></Field>
            </ActionForm>
          ) : (
            <EmptyState title="Sign in to submit a challenge" action={<LinkButton href="/login?next=/programme/challenges">Sign in</LinkButton>} />
          )}
        </Card>
      </Section>
    </>
  );
}
