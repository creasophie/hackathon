import Link from "next/link";
import { Card, StatusBadge, Tabs, Progress, Badge } from "@/components/ui";
import type { PollResult } from "@/lib/decide";
import { closePoll } from "@/app/decide/actions";
import { PollVoteForm } from "./forms";
import { timeAgo } from "@/lib/utils";

export function DecideTabs({ active }: { active: string }) {
  return (
    <div className="wrap pt-6">
      <Tabs
        active={active}
        items={[
          { href: "/decide", label: "Overview" },
          { href: "/decide/proposals", label: "Proposals" },
          { href: "/decide/ideas", label: "Ideas" },
          { href: "/decide/polls", label: "Polls" },
        ]}
      />
    </div>
  );
}

export function PollCard({
  r,
  signedIn,
  canManage,
}: {
  r: PollResult;
  signedIn: boolean;
  canManage?: boolean;
}) {
  const { poll } = r;
  const ranked = poll.kind === "ranked";
  const sorted = [...r.results].sort((a, b) => b.score - a.score);
  return (
    <Card className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-medium">{poll.question}</h3>
          {poll.description ? <p className="mt-1 text-sm text-ivory-dim">{poll.description}</p> : null}
          <p className="mt-1 font-mono text-xs text-ivory-mute">
            {poll.kind} · {r.voterCount} voter{r.voterCount === 1 ? "" : "s"} · {timeAgo(poll.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={poll.status} />
          {ranked ? <Badge tone="violet">Borda</Badge> : null}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          {poll.status === "open" && signedIn ? (
            <PollVoteForm pollId={poll.id} kind={poll.kind} options={r.options} myVotes={r.myVotes} />
          ) : poll.status === "open" ? (
            <p className="text-sm text-ivory-dim">
              <Link href="/login?next=/decide/polls" className="text-signal underline">
                Sign in
              </Link>{" "}
              to vote.
            </p>
          ) : (
            <p className="text-sm text-ivory-dim">This poll is closed.</p>
          )}
        </div>
        <ol className="grid gap-3" aria-label="Results">
          {sorted.map((o, i) => (
            <li key={o.id} className="grid gap-1">
              <div className="flex justify-between gap-2 text-sm">
                <span className={i === 0 && o.score > 0 ? "text-lime" : ""}>{o.label}</span>
                <span className="font-mono text-xs text-ivory-mute">
                  {ranked ? `${o.score} pts · ${o.votes} ranked` : `${o.votes}`}
                </span>
              </div>
              <Progress value={o.score / r.maxScore} color={i === 0 && o.score > 0 ? "var(--lime)" : "var(--signal)"} />
            </li>
          ))}
          {ranked ? (
            <li className="text-xs text-ivory-mute">Borda count: rank #1 earns {r.options.length - 1} pts, last earns 0.</li>
          ) : null}
        </ol>
      </div>
      {canManage ? (
        <form action={closePoll}>
          <input type="hidden" name="pollId" value={poll.id} />
          <button type="submit" className="font-mono text-xs text-ivory-mute underline hover:text-ivory">
            {poll.status === "open" ? "Close poll" : "Reopen poll"}
          </button>
        </form>
      ) : null}
    </Card>
  );
}
