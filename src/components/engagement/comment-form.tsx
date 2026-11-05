"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { addComment } from "@/app/engagement-actions";
import { FormMessage, SubmitButton, Textarea } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import type { TargetType } from "@/db/schema/engagement";

export function CommentForm({
  targetType,
  targetId,
  path,
  parentId,
  signedIn,
  placeholder = "Add to the discussion…",
}: {
  targetType: TargetType;
  targetId: string;
  path: string;
  parentId?: string;
  signedIn: boolean;
  placeholder?: string;
}) {
  const [state, action] = useActionState(addComment, initialActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);

  if (!signedIn) {
    return (
      <p className="rounded-[var(--radius-sm)] px-4 py-3 text-sm text-ivory-dim ring-1 ring-inset ring-line">
        <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-signal underline-offset-4 hover:underline">
          Sign in
        </Link>{" "}
        or{" "}
        <Link href="/join" className="text-signal underline-offset-4 hover:underline">
          join
        </Link>{" "}
        to take part in the discussion.
      </p>
    );
  }

  return (
    <form ref={ref} action={action} className="grid gap-3">
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <input type="hidden" name="path" value={path} />
      {parentId ? <input type="hidden" name="parentId" value={parentId} /> : null}
      <Textarea name="body" required minLength={2} maxLength={5000} rows={3} placeholder={placeholder} aria-label="Comment" />
      <FormMessage state={state} />
      <div className="flex justify-end">
        <SubmitButton size="sm" pendingLabel="Posting…">
          Post
        </SubmitButton>
      </div>
    </form>
  );
}
