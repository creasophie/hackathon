import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { speakers } from "@/db/schema";
import { Card, EmptyState, LinkButton, PageHeader, Section } from "@/components/ui";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { OfferExpertiseForm, SuggestExpertForm } from "@/components/experts/forms";
import { getExpertThemeTitles, getSpeakers } from "@/lib/programme";
import { getUpvotes } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Experts & speakers" };

const STATUS_LABEL: Record<string, string> = { suggested: "Suggested", contacted: "Contacted", confirmed: "Confirmed", declined: "Declined" };

export default async function ExpertsPage() {
  const [user, rows] = await Promise.all([getCurrentUser(), getSpeakers()]);
  const ids = rows.map((r) => r.speaker.id);
  const votes = await getUpvotes("speaker", ids, user?.id);
  const [mine] = user ? await db.select({ id: speakers.id }).from(speakers).where(eq(speakers.userId, user.id)).limit(1) : [];
  const visible = rows.filter((r) => r.speaker.status !== "declined");
  const confirmed = visible.filter((r) => r.speaker.status === "confirmed");
  const others = visible
    .filter((r) => r.speaker.status !== "confirmed")
    .sort((a, b) => (votes.counts.get(b.speaker.id) ?? 0) - (votes.counts.get(a.speaker.id) ?? 0));

  const themeRows = await getExpertThemeTitles();

  const item = ({ speaker: s }: (typeof rows)[number]) => (
    <li key={s.id}>
      <Card className="flex gap-4 p-5 sm:p-5">
        <UpvoteButton targetType="speaker" targetId={s.id} count={votes.counts.get(s.id) ?? 0} upvoted={votes.mine.has(s.id)} signedIn={!!user} path="/experts" className="h-fit" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ivory-mute">{STATUS_LABEL[s.status]}{s.userId ? " · member" : ""}</p>
          <h3 className="mt-0.5 text-lg font-medium">
            <Link href={`/experts/${s.id}`} className="hover:text-signal">{s.name}</Link>
          </h3>
          <p className="text-sm text-ivory-dim">{[s.expertise, s.affiliation].filter(Boolean).join(" · ")}</p>
          {s.talkTitle ? <p className="mt-2 text-sm"><span className="eyebrow mr-2">Opening</span>{s.talkTitle}</p> : null}
          {themeRows.get(s.id)?.length ? (
            <p className="mt-2 text-xs text-ivory-mute">Themes: {themeRows.get(s.id)!.join(", ")}</p>
          ) : null}
        </div>
      </Card>
    </li>
  );

  return (
    <>
      <PageHeader sketch="fig1"
        eyebrow="Experts & speakers"
        title="People who know the problem"
        lede="The hackathon opens with short introductions by people who work on these problems every day. Experts share their experience, bring concrete challenges and context, and can be consulted during the hackathon."
        actions={
          mine ? <LinkButton href={`/experts/${mine.id}`}>My expert page</LinkButton> : user ? <LinkButton href="#offer">Add yourself as an expert</LinkButton> : null
        }
      />
      <Section eyebrow={`${confirmed.length} confirmed`} title="Opening the hackathon">
        {confirmed.length ? (
          <ul className="grid gap-3 md:grid-cols-2">{confirmed.map(item)}</ul>
        ) : (
          <EmptyState title="No confirmed experts yet" body="The organisers confirm experts once they said yes. Suggested experts are below." />
        )}
      </Section>
      <Section eyebrow={`${others.length} suggested or contacted`} title="Suggested experts">
        {others.length ? (
          <ul className="grid gap-3 md:grid-cols-2">{others.map(item)}</ul>
        ) : (
          <EmptyState title="No suggestions yet" body="Know someone who should open the day or advise a group? Suggest them below." />
        )}
      </Section>
      <Section id="offer" eyebrow="Contribute" title={user ? "Bring expertise" : "Sign in to contribute"}>
        {user ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {!mine ? (
              <Card>
                <h3 className="display mb-1 text-2xl">Add yourself</h3>
                <p className="mb-4 text-sm text-ivory-dim">You get your own expert page, where you can link the themes you know about.</p>
                <OfferExpertiseForm affiliation={user.organisation} />
              </Card>
            ) : null}
            <Card>
              <h3 className="display mb-1 text-2xl">Suggest someone</h3>
              <p className="mb-4 text-sm text-ivory-dim">The organisers reach out. Only people who said yes are shown as confirmed.</p>
              <SuggestExpertForm />
            </Card>
          </div>
        ) : (
          <EmptyState title="For invited members" action={<LinkButton href="/login?next=/experts%23offer">Sign in</LinkButton>} />
        )}
      </Section>
    </>
  );
}

