import Link from "next/link";
import { UpvoteButton } from "@/components/engagement/upvote-button";
import { DISCIPLINE_COLOR, normalizeDiscipline } from "@/lib/taxonomy";
import type { Theme } from "@/lib/programme";

const STATUS_LABEL: Record<string, string> = { proposed: "Under review", adopted: "Selected", archived: "Parked" };

/** Text-first theme card: the idea, its field, who shared it, and its support. */
export function ThemeCard({
  theme,
  votes,
  upvoted,
  signedIn,
  submitter,
  parentTitle,
  subCount = 0,
  experts = [],
  showVote = true,
}: {
  theme: Theme;
  votes: number;
  upvoted: boolean;
  signedIn: boolean;
  submitter?: string | null;
  parentTitle?: string | null;
  subCount?: number;
  experts?: string[];
  showVote?: boolean;
}) {
  const field = theme.discipline ? normalizeDiscipline(theme.discipline) : null;
  return (
    <article className="group relative flex gap-4 rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line transition hover:ring-line-strong">
      {showVote ? (
        <div className="relative z-10">
          <UpvoteButton targetType="theme" targetId={theme.id} count={votes} upvoted={upvoted} signedIn={signedIn} path="/themes" />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ivory-mute">
          <span className={theme.status === "adopted" ? "font-medium text-signal" : undefined}>{STATUS_LABEL[theme.status] ?? theme.status}</span>
          {field ? (
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full" style={{ background: DISCIPLINE_COLOR[field].light }} />
              {field}
            </span>
          ) : null}
          {parentTitle ? <span>part of {parentTitle}</span> : null}
        </div>
        <h3 className="mt-1.5 text-lg font-medium leading-snug">
          <Link href={`/themes/${theme.slug}`} className="after:absolute after:inset-0 group-hover:text-signal">
            {theme.title}
          </Link>
        </h3>
        {(theme.tagline ?? theme.description) ? <p className="mt-1 line-clamp-3 text-sm text-ivory-dim">{theme.tagline ?? theme.description}</p> : null}
        <p className="mt-3 text-xs text-ivory-mute">
          {[
            submitter && submitter.trim().toLowerCase() !== "the community" ? `shared by ${submitter}` : null,
            subCount ? `${subCount} subtheme${subCount === 1 ? "" : "s"}` : null,
            experts.length ? `with ${experts.join(", ")}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </article>
  );
}
