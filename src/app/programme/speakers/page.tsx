import { Button, Card, EmptyState, LinkButton, PageHeader, Section, StatusBadge } from "@/components/ui";
import { Field, Input, Textarea } from "@/components/ui/form";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { ProgrammeTabs } from "@/components/programme/nav";
import { ActionForm } from "@/components/programme/action-form";
import { SPEAKER_STATUSES, getSpeakers } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser, isSteward } from "@/lib/session";
import { humanize } from "@/lib/utils";
import { setSpeakerStatus, suggestSpeaker } from "../actions";

export const metadata = { title: "Experts & speakers · Programme" };

export default async function SpeakersPage() {
  const [user, rows] = await Promise.all([getCurrentUser(), getSpeakers()]);
  const votes = await getUpvotes("speaker", rows.map((r) => r.speaker.id), user?.id);
  const steward = isSteward(user);
  const sorted = [...rows].sort((a, b) => (votes.counts.get(b.speaker.id) ?? 0) - (votes.counts.get(a.speaker.id) ?? 0));

  return (
    <>
      <PageHeader eyebrow="Programme · people" title="Experts & speakers" lede="Who should be in the room? Suggest experts, mentors and speakers. Stewards reach out; only people who said yes are shown as confirmed." />
      <ProgrammeTabs active="/programme/speakers" />
      <Section>
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <div>
            {sorted.length === 0 ? (
              <EmptyState title="No suggestions yet" body="Know someone who should mentor, speak or bring expertise? Suggest them." />
            ) : (
              <ul className="grid gap-3">
                {sorted.map(({ speaker: s, suggestedBy }) => (
                  <li key={s.id}>
                    <Card className="flex gap-4">
                      <UpvoteButton targetType="speaker" targetId={s.id} count={votes.counts.get(s.id) ?? 0} upvoted={votes.mine.has(s.id)} signedIn={!!user} path="/programme/speakers" className="h-fit" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-medium">{s.name}</h3>
                          <StatusBadge status={s.status} />
                        </div>
                        {s.affiliation ? <p className="text-sm text-ivory-dim">{s.affiliation}</p> : null}
                        <p className="mt-2 text-sm"><span className="eyebrow mr-2">Expertise</span>{s.expertise}</p>
                        {s.why ? <p className="mt-1 text-sm text-ivory-dim">{s.why}</p> : null}
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-ivory-mute">
                          {s.link ? <a href={s.link} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">Profile ↗</a> : null}
                          {suggestedBy?.name ? <span>suggested by {suggestedBy.name}</span> : null}
                        </div>
                        {steward ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {SPEAKER_STATUSES.filter((x) => x !== s.status).map((x) => (
                              <form key={x} action={setSpeakerStatus}>
                                <input type="hidden" name="id" value={s.id} />
                                <input type="hidden" name="status" value={x} />
                                <Button type="submit" size="sm" variant="ghost">→ {humanize(x)}</Button>
                              </form>
                            ))}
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
            <h2 className="display mb-4 text-2xl">Suggest an expert</h2>
            {user ? (
              <ActionForm action={suggestSpeaker} submitLabel="Suggest" pendingLabel="Sending…">
                <Field label="Name" htmlFor="s-name"><Input id="s-name" name="name" required /></Field>
                <Field label="Affiliation" htmlFor="s-aff"><Input id="s-aff" name="affiliation" /></Field>
                <Field label="Expertise" htmlFor="s-exp"><Input id="s-exp" name="expertise" required placeholder="e.g. early-warning systems" /></Field>
                <Field label="Why them?" htmlFor="s-why"><Textarea id="s-why" name="why" rows={3} /></Field>
                <Field label="Link" htmlFor="s-link"><Input id="s-link" name="link" type="url" placeholder="https://" /></Field>
              </ActionForm>
            ) : (
              <LinkButton href="/login?next=/programme/speakers">Sign in to suggest</LinkButton>
            )}
          </Card>
        </div>
      </Section>
    </>
  );
}
