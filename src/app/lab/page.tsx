import type { Metadata } from "next";
import { CardLink, EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { listConversations } from "@/lib/lab";
import { getLabAssistant } from "@/lib/ai";
import { getCurrentUser } from "@/lib/session";
import { STAGE_INFO } from "@/lib/taxonomy";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Lab" };

const STEPS = [
  ["Talk", "Have an open conversation as a group, and record it."],
  ["Transcribe", "Paste or load the transcript here."],
  ["Summarise", "The AI lists insights, challenges, opportunities and questions."],
  ["Diverge", "It suggests at least three different directions, never just one."],
  ["Choose", "The group discusses, corrects, rejects and selects."],
  ["Develop", "A selected direction becomes a result linked to its theme."],
];

export default async function LabPage() {
  const [user, rows] = await Promise.all([getCurrentUser(), listConversations()]);
  const ai = getLabAssistant();

  return (
    <>
      <PageHeader sketch="bird"
        eyebrow="Lab · experiment"
        title="From conversation to direction"
        lede="Groups record their conversations and use AI as a creative facilitator: it summarises and suggests possibilities, and the group stays in control of what to develop."
        actions={user ? <LinkButton href="/lab/new">Start a conversation</LinkButton> : <LinkButton href="/login?next=/lab/new">Sign in to start</LinkButton>}
      />
      <Section>
        <ol className="grid gap-px overflow-hidden rounded-[var(--radius)] bg-line ring-1 ring-line sm:grid-cols-3 lg:grid-cols-6">
          {STEPS.map(([t, b], i) => (
            <li key={t} className="bg-ink-1 p-5">
              <p className="font-mono text-xs text-signal">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-2 font-medium">{t}</p>
              <p className="mt-1 text-sm text-ivory-dim">{b}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-ivory-mute">
          {ai ? `AI on this platform: ${ai.model}. ` : "No AI is connected to this platform yet: groups copy a ready-made prompt into their own AI and paste the answer back. "}
          What the AI writes is always marked as such, and can be corrected or rejected.
        </p>
      </Section>
      <Section eyebrow={`${rows.length} conversations`} title="Conversations">
        {rows.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map(({ c, theme, group, author }) => (
              <CardLink key={c.id} href={`/lab/${c.id}`}>
                <p className="text-xs text-ivory-mute">
                  {STAGE_INFO[c.stage].label}
                  {theme?.title ? ` · ${theme.title}` : ""}
                  {group?.name ? ` · ${group.name}` : ""}
                </p>
                <h3 className="mt-1 text-lg font-medium group-hover:text-signal">{c.title}</h3>
                <p className="mt-1 text-xs text-ivory-mute">
                  {c.summary ? "Summarised" : c.transcript ? "Transcript added" : "Waiting for a transcript"} · {author?.name ? `${author.name} · ` : ""}{timeAgo(c.updatedAt)}
                </p>
              </CardLink>
            ))}
          </div>
        ) : (
          <EmptyState title="No conversations yet" body="During the hackathon each group adds its conversation here. You can try it out now with any recorded discussion." action={user ? <LinkButton href="/lab/new">Start a conversation</LinkButton> : undefined} />
        )}
      </Section>
    </>
  );
}
