"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleUpvote } from "@/app/engagement-actions";
import type { TargetType } from "@/db/schema/engagement";
import { cn } from "@/lib/utils";

export function UpvoteButton({
  targetType,
  targetId,
  count,
  upvoted,
  signedIn,
  path,
  className,
}: {
  targetType: TargetType;
  targetId: string;
  count: number;
  upvoted: boolean;
  signedIn: boolean;
  path: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useOptimistic({ count, upvoted }, (s, next: boolean) => ({
    upvoted: next,
    count: s.count + (next ? 1 : -1),
  }));

  return (
    <button
      type="button"
      aria-pressed={state.upvoted}
      aria-label={state.upvoted ? "Remove your vote" : "Vote up"}
      disabled={pending}
      onClick={() => {
        if (!signedIn) {
          router.push(`/login?next=${encodeURIComponent(path)}`);
          return;
        }
        start(async () => {
          setState(!state.upvoted);
          await toggleUpvote({ targetType, targetId, path });
          router.refresh();
        });
      }}
      className={cn(
        "group inline-flex min-w-14 flex-col items-center justify-center rounded-[var(--radius-sm)] px-2.5 py-1.5 font-mono text-sm ring-1 ring-inset transition",
        state.upvoted ? "bg-signal text-ink ring-signal" : "text-ivory-dim ring-line-strong hover:text-ivory hover:ring-signal",
        className,
      )}
    >
      <svg viewBox="0 0 12 8" className="h-2 w-3 transition group-hover:-translate-y-0.5" aria-hidden>
        <path d="M6 0 12 8H0Z" fill="currentColor" />
      </svg>
      <span className="tabular-nums">{state.count}</span>
    </button>
  );
}
