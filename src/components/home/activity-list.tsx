import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/layout-bits";
import { LinkButton } from "@/components/ui/button";
import { humanize, timeAgo } from "@/lib/utils";
import type { ActivityRow } from "@/lib/art-pulse";

export function ActivityList({ rows, dense }: { rows: ActivityRow[]; dense?: boolean }) {
  if (rows.length === 0)
    return (
      <EmptyState
        title="The pulse starts with you"
        body="Nothing has happened here yet. Join, claim a task or post a proposal and it shows up live."
        action={<LinkButton href="/join">Join the initiative</LinkButton>}
      />
    );
  return (
    <ol className="divide-y divide-line">
      {rows.map((r) => {
        const body = (
          <div className={`flex items-start gap-3 ${dense ? "py-3" : "py-4"}`}>
            {r.actorSeed ? (
              <Avatar seed={r.actorSeed} name={r.actorName ?? "Someone"} size={dense ? 28 : 34} />
            ) : (
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-3 font-mono text-[0.6rem] text-ivory-mute">WP</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug text-ivory-dim">
                {r.actorName ? <span className="font-medium text-ivory">{r.actorName} </span> : null}
                {r.summary}
              </p>
              <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-[0.1em] text-ivory-mute">
                {humanize(r.targetType)} · {timeAgo(r.createdAt)}
              </p>
            </div>
            {r.href ? <span className="text-ivory-mute transition group-hover:translate-x-0.5 group-hover:text-signal" aria-hidden>→</span> : null}
          </div>
        );
        return (
          <li key={r.id}>
            {r.href ? (
              <Link href={r.href} className="group block rounded-sm hover:bg-ivory/[0.03]">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}
