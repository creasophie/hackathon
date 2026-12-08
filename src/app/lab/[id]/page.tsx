import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { Discussion } from "@/components/engagement/discussion";
import { AddDirectionForm, EditDirectionForm, GenerateButton, OwnAiPanel, SummaryForm, TranscriptForm } from "@/components/lab/forms";
import { buildLabContext, canEditConversation, getConversation, getDirections, type Direction } from "@/lib/lab";
import { getLabAssistant, manualPrompt } from "@/lib/ai";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { STAGE_INFO } from "@/lib/taxonomy";
import { developDirection, setDirectionStatus } from "../actions";

// Summarising a long transcript can take a while.
export const maxDuration = 300;

type Props = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = UUID.test(id) ? await getConversation(id) : null;
  return { title: row ? `${row.c.title} · Lab` : "Lab" };
}

const STATUS_LABEL: Record<Direction["status"], string> = { suggested: "Suggested", shortlisted: "Shortlisted", selected: "Selected", rejected: "Rejected" };
const STATUS_TONE: Record<Direction["status"], "muted" | "violet" | "lime" | "danger"> = { suggested: "muted", shortlisted: "violet", selected: "lime", rejected: "danger" };

export default async function ConversationPage({ params }: Props) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const row = await getConversation(id);
  if (!row) notFound();
  const { c, theme, group, author } = row;
  const user = await getCurrentUser();
  const [dirs, canEdit] = await Promise.all([getDirections(c.id), canEditConversation(c, user)]);
  const votes = await getUpvotes("direction", dirs.map((d) => d.id), user?.id);
  const ai = getLabAssistant();
  const hasTranscript = c.transcript.trim().length > 0;
  const prompt = canEdit && hasTranscript && !ai ? manualPrompt(await buildLabContext(c)) : null;
  const path = `/lab/${c.id}`;
  const fromAi = c.summarySource?.startsWith("ai:");
  const order: Direction["status"][] = ["selected", "shortlisted", "suggested", "rejected"];
  const sorted = [...dirs].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || (votes.counts.get(b.id) ?? 0) - (votes.counts.get(a.id) ?? 0));
  const ins = c.insights;

  const statusButton = (d: Direction, status: Direction["status"], label: string, variant: "secondary" | "ghost" | "lime" = "ghost") => (
    <form action={setDirectionStatus}>
      <input type="hidden" name="directionId" value={d.id} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" size="sm" variant={variant}>{label}</Button>
    </form>
  );

  return (
    <>
      <PageHeader
        eyebrow={`Lab · ${STAGE_INFO[c.stage].label}`}
        title={c.title}
        lede={c.objectives ?? undefined}
      >
        <p className="mt-4 text-sm text-ivory-dim">
          {theme ? <>Theme <Link href={`/themes/${theme.slug}`} className="text-signal underline">{theme.title}</Link> · </> : null}
          {group ? <>Group <Link href={`/groups/${group.slug}`} className="text-signal underline">{group.name}</Link> · </> : null}
          {author?.name ? <>started by <Link href={`/people/${author.handle}`} className="underline">{author.name}</Link></> : null}
        </p>
      </PageHeader>

      {/* 1–2 · Transcript */}
      <Section eyebrow="Step 1–2" title="The conversation">
        {canEdit ? (
          <details open={!hasTranscript} className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line">
            <summary className="cursor-pointer font-medium">{hasTranscript ? `Transcript · ${c.transcript.split(/\s+/).length} words (edit)` : "Add the transcript"}</summary>
            <div className="mt-4"><TranscriptForm id={c.id} transcript={c.transcript} objectives={c.objectives} /></div>
          </details>
        ) : hasTranscript ? (
          <details className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line">
            <summary className="cursor-pointer font-medium">Transcript · {c.transcript.split(/\s+/).length} words</summary>
            <p className="mt-4 max-h-[60vh] overflow-y-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-ivory-dim">{c.transcript}</p>
          </details>
        ) : (
          <EmptyState title="No transcript yet" body="The group hasn't added its conversation yet." />
        )}
      </Section>

      {/* 3–4 · Summary and insights */}
      <Section eyebrow="Step 3–4" title="What was said">
        {c.summary || ins ? (
          <div className="grid gap-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ivory-mute">
              {fromAi ? <Badge tone="violet">AI suggestion · {c.summarySource!.slice(3)}</Badge> : <Badge tone="muted">Written or corrected by the group</Badge>}
              {fromAi ? <span>Check it against what you remember: the AI can be wrong.</span> : null}
            </div>
            {c.summary ? <p className="max-w-3xl whitespace-pre-line text-lg leading-relaxed">{c.summary}</p> : null}
            {ins ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {([["Insights", ins.insights], ["Challenges", ins.challenges], ["Opportunities", ins.opportunities], ["Open questions", ins.questions]] as const).map(([label, items]) => (
                  <Card key={label} className="p-5 sm:p-5">
                    <p className="eyebrow mb-2">{label}</p>
                    {items.length ? (
                      <ul className="grid gap-1.5 text-sm text-ivory-dim">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
                    ) : (
                      <p className="text-sm text-ivory-mute">None noted.</p>
                    )}
                  </Card>
                ))}
              </div>
            ) : null}
            {canEdit ? (
              <details className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line">
                <summary className="cursor-pointer text-sm font-medium">Correct or refine</summary>
                <div className="mt-4"><SummaryForm id={c.id} summary={c.summary} insights={ins} /></div>
              </details>
            ) : null}
          </div>
        ) : canEdit ? null : (
          <EmptyState title="Not summarised yet" />
        )}
        {canEdit && hasTranscript ? (
          <Card className="mt-6">
            {ai ? (
              <>
                <p className="mb-3 text-sm text-ivory-dim">
                  The AI reads the transcript together with the theme, its experts&apos; context and your objectives, and suggests a summary and at least three directions.
                </p>
                <GenerateButton id={c.id} again={dirs.length > 0} />
              </>
            ) : prompt ? (
              <>
                <p className="mb-4 text-sm text-ivory-dim">No AI is connected to the platform. Use your own: the prompt below already contains the theme, the experts&apos; context and your transcript.</p>
                <OwnAiPanel id={c.id} prompt={prompt} />
              </>
            ) : null}
          </Card>
        ) : null}
        {canEdit && !hasTranscript ? <p className="mt-4 text-sm text-ivory-mute">Add the transcript first; then the AI can help.</p> : null}
      </Section>

      {/* 5–9 · Directions */}
      <Section eyebrow="Step 5–9" title="Possible directions">
        <p className="mb-6 max-w-3xl text-sm text-ivory-dim">
          Discuss them, support the ones you believe in, and choose. Shortlist promising ones; select what you will develop; reject what doesn&apos;t fit. A selected direction becomes a result in the archive.
        </p>
        {sorted.length ? (
          <ul className="grid gap-3">
            {sorted.map((d) => (
              <li key={d.id}>
                <Card className={`flex gap-4 ${d.status === "rejected" ? "opacity-60" : ""}`}>
                  <UpvoteButton targetType="direction" targetId={d.id} count={votes.counts.get(d.id) ?? 0} upvoted={votes.mine.has(d.id)} signedIn={!!user} path={path} className="h-fit" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
                      <span className="text-xs text-ivory-mute">{d.source === "ai" ? `suggested by AI${d.model ? ` (${d.model})` : ""}` : "added by the group"}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-medium">{d.title}</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-ivory-dim">{d.summary}</p>
                    {d.rationale ? <p className="mt-2 text-sm"><span className="eyebrow mr-2">Why</span>{d.rationale}</p> : null}
                    {canEdit ? (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {d.status !== "shortlisted" && d.status !== "selected" ? statusButton(d, "shortlisted", "Shortlist", "secondary") : null}
                        {d.status !== "selected" ? statusButton(d, "selected", "Select", "lime") : null}
                        {d.status !== "rejected" ? statusButton(d, "rejected", "Reject") : statusButton(d, "suggested", "Reconsider")}
                        {d.status === "selected" ? (
                          <form action={developDirection}>
                            <input type="hidden" name="directionId" value={d.id} />
                            <Button type="submit" size="sm">{d.projectId ? "Open result →" : "Develop into a result →"}</Button>
                          </form>
                        ) : null}
                      </div>
                    ) : d.projectId ? (
                      <form action={developDirection} className="mt-3">
                        <input type="hidden" name="directionId" value={d.id} />
                        <Button type="submit" size="sm" variant="secondary">Open result →</Button>
                      </form>
                    ) : null}
                    {canEdit ? (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs text-ivory-mute hover:text-ivory">Refine</summary>
                        <div className="mt-3"><EditDirectionForm d={d} /></div>
                      </details>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No directions yet" body={canEdit ? "Ask the AI for suggestions above, or add your own." : "The group hasn't explored directions yet."} />
        )}
        {canEdit ? (
          <Card className="mt-6 max-w-2xl">
            <p className="eyebrow mb-3">Add your own direction</p>
            <AddDirectionForm id={c.id} />
          </Card>
        ) : null}
      </Section>

      <Section>
        <Discussion targetType="conversation" targetId={c.id} path={path} />
        <p className="mt-6 text-sm"><LinkButton href="/lab" variant="ghost" size="sm">← All conversations</LinkButton></p>
      </Section>
    </>
  );
}
