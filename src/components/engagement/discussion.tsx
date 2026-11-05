import Link from "next/link";
import { getComments } from "@/lib/engagement";
import { getCurrentUser } from "@/lib/session";
import { deleteComment } from "@/app/engagement-actions";
import type { TargetType } from "@/db/schema/engagement";
import { Avatar } from "@/components/ui/avatar";
import { timeAgo } from "@/lib/utils";
import { CommentForm } from "./comment-form";

/** Full threaded discussion for any target. Server component: drop it into any detail page. */
export async function Discussion({
  targetType,
  targetId,
  path,
  title = "Discussion",
}: {
  targetType: TargetType;
  targetId: string;
  path: string;
  title?: string;
}) {
  const [items, viewer] = await Promise.all([getComments(targetType, targetId), getCurrentUser()]);
  const roots = items.filter((c) => !c.parentId);
  const replies = (id: string) => items.filter((c) => c.parentId === id);

  return (
    <section aria-labelledby={`disc-${targetId}`} className="grid gap-5">
      <h2 id={`disc-${targetId}`} className="flex items-baseline gap-3">
        <span className="display text-3xl">{title}</span>
        <span className="font-mono text-xs text-ivory-mute">{items.length}</span>
      </h2>
      {roots.length === 0 ? <p className="text-sm text-ivory-mute">No comments yet. Start the conversation.</p> : null}
      <ol className="grid gap-4">
        {roots.map((c) => (
          <li key={c.id} className="grid gap-3">
            <CommentItem c={c} viewerId={viewer?.id} path={path} />
            {replies(c.id).length ? (
              <ol className="ml-6 grid gap-3 border-l border-line pl-4 sm:ml-10">
                {replies(c.id).map((r) => (
                  <li key={r.id}>
                    <CommentItem c={r} viewerId={viewer?.id} path={path} />
                  </li>
                ))}
              </ol>
            ) : null}
            {viewer ? (
              <details className="ml-6 sm:ml-10">
                <summary className="cursor-pointer text-xs text-ivory-mute hover:text-ivory">Reply</summary>
                <div className="mt-2">
                  <CommentForm targetType={targetType} targetId={targetId} path={path} parentId={c.id} signedIn placeholder="Write a reply…" />
                </div>
              </details>
            ) : null}
          </li>
        ))}
      </ol>
      <CommentForm targetType={targetType} targetId={targetId} path={path} signedIn={!!viewer} />
    </section>
  );
}

function CommentItem({
  c,
  viewerId,
  path,
}: {
  c: Awaited<ReturnType<typeof getComments>>[number];
  viewerId?: string;
  path: string;
}) {
  return (
    <article className="flex gap-3">
      <Avatar seed={c.author.avatarSeed} name={c.author.name} size={32} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link href={`/people/${c.author.handle}`} className="font-medium hover:text-signal">
            {c.author.name}
          </Link>
          <span className="font-mono text-[0.7rem] text-ivory-mute">{timeAgo(c.createdAt)}</span>
          {viewerId === c.author.id ? (
            <form action={deleteComment} className="ml-auto">
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="path" value={path} />
              <button type="submit" className="text-[0.7rem] text-ivory-mute hover:text-danger">
                Delete
              </button>
            </form>
          ) : null}
        </p>
        <p className="prose-wpgp mt-1 text-[0.95rem]">{c.body}</p>
      </div>
    </article>
  );
}
