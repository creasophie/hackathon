import { EmptyState, LinkButton, PageHeader, Section, Card } from "@/components/ui";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ThemeCard } from "@/components/programme/cards";
import { ActionForm } from "@/components/programme/action-form";
import { getChallenges, getThemes } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { proposeTheme } from "../actions";

export const metadata = { title: "Themes · Programme" };

export default async function ThemesPage() {
  const [user, themes, challenges] = await Promise.all([getCurrentUser(), getThemes(), getChallenges()]);
  const votes = await getUpvotes("theme", themes.map((t) => t.id), user?.id);
  const sorted = [...themes].sort((a, b) => (votes.counts.get(b.id) ?? 0) - (votes.counts.get(a.id) ?? 0));
  return (
    <>
      <PageHeader eyebrow="Programme · themes" title="Themes" lede="Themes are proposed by anyone and adopted by stewards once the community backs them. Upvote what matters to you." />
      <ProgrammeTabs active="/programme/themes" />
      <Section>
        {sorted.length === 0 ? (
          <EmptyState title="No themes yet" body="Propose the first one below." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((t) => (
              <ThemeCard key={t.id} theme={t} count={votes.counts.get(t.id) ?? 0} upvoted={votes.mine.has(t.id)} signedIn={!!user} challengeCount={challenges.filter((c) => c.challenge.themeId === t.id).length} />
            ))}
          </div>
        )}
      </Section>
      <Section id="propose" eyebrow="Your idea" title="Propose a theme">
        <Card className="max-w-2xl">
          {user ? (
            <ActionForm action={proposeTheme} submitLabel="Propose theme" pendingLabel="Proposing…">
              <Field label="Title" htmlFor="t-title"><Input id="t-title" name="title" required maxLength={120} placeholder="e.g. Peace as an economy" /></Field>
              <Field label="Tagline" htmlFor="t-tag"><Input id="t-tag" name="tagline" required maxLength={200} placeholder="One line that makes people curious" /></Field>
              <Field label="Description" htmlFor="t-desc"><Textarea id="t-desc" name="description" required rows={5} placeholder="Why this theme, what kinds of challenges belong to it?" /></Field>
            </ActionForm>
          ) : (
            <EmptyState title="Sign in to propose a theme" action={<LinkButton href="/login?next=/programme/themes">Sign in</LinkButton>} />
          )}
        </Card>
      </Section>
    </>
  );
}
