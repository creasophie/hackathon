import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, PageHeader } from "@/components/ui";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/organise/action-form";
import { DocBody } from "@/components/organise/doc-body";
import { Discussion } from "@/components/engagement/discussion";
import { updateDoc } from "../actions";
import { getDocument } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { formatDateTime, humanize, timeAgo } from "@/lib/utils";

export default async function DocPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ rev?: string }> }) {
  const { slug } = await params;
  const { rev } = await searchParams;
  const [doc, viewer] = await Promise.all([getDocument(slug), getCurrentUser()]);
  if (!doc) notFound();
  const path = `/docs/${slug}`;
  const shown = rev ? doc.revisions.find((r) => r.id === rev) : null;

  return (
    <>
      <PageHeader eyebrow={`Docs · ${humanize(doc.kind)}`} title={shown?.title ?? doc.title}>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-ivory-mute">
          {doc.workstream ? <Link href={`/organise/${doc.workstream.slug}`} className="hover:text-ivory">{doc.workstream.title}</Link> : null}
          <span>updated {timeAgo(doc.updatedAt)}{doc.editorName ? ` by ${doc.editorName}` : ""}</span>
          <span>{doc.revisions.length} {doc.revisions.length === 1 ? "revision" : "revisions"}</span>
        </div>
      </PageHeader>
      <div className="wrap grid gap-10 py-12 lg:grid-cols-[2fr_1fr]">
        <article className="grid content-start gap-8">
          {shown ? (
            <Card className="ring-violet/40">
              <p className="text-sm">
                Viewing revision from {formatDateTime(shown.createdAt)}{shown.editor ? ` by ${shown.editor}` : ""}.{" "}
                <Link href={path} className="text-signal underline">Back to current</Link>
              </p>
            </Card>
          ) : null}
          <DocBody body={shown?.body ?? doc.body} />
          {viewer && !shown ? (
            <details className="rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line">
              <summary className="cursor-pointer font-medium">Edit this doc</summary>
              <div className="mt-4">
                <ActionForm action={updateDoc} submitLabel="Save revision" pendingLabel="Saving…" reset={false}>
                  <input type="hidden" name="id" value={doc.id} />
                  <Field label="Title" htmlFor="ed-title">
                    <Input id="ed-title" name="title" defaultValue={doc.title} required minLength={3} />
                  </Field>
                  <Field label="Body" htmlFor="ed-body">
                    <Textarea id="ed-body" name="body" defaultValue={doc.body} rows={16} />
                  </Field>
                  <Field label="Change note" htmlFor="ed-note">
                    <Input id="ed-note" name="note" placeholder="What did you change?" />
                  </Field>
                </ActionForm>
              </div>
            </details>
          ) : !viewer ? (
            <p className="text-sm text-ivory-mute">
              <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-signal underline">Sign in</Link> to edit this doc.
            </p>
          ) : null}
        </article>
        <aside>
          <h2 className="eyebrow mb-3">Revision history</h2>
          {doc.revisions.length ? (
            <ol className="grid gap-2">
              {doc.revisions.map((r, i) => (
                <li key={r.id}>
                  <Link href={i === 0 ? path : `${path}?rev=${r.id}`} className="block rounded-[var(--radius-sm)] p-3 ring-1 ring-inset ring-line hover:bg-ink-1" aria-current={(shown?.id ?? doc.revisions[0]?.id) === r.id ? "true" : undefined}>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-ivory-mute">{formatDateTime(r.createdAt)}</span>
                      {i === 0 ? <Badge tone="lime">current</Badge> : null}
                    </div>
                    <p className="text-sm">{r.editor ?? "Someone"}{r.note ? `: ${r.note}` : ""}</p>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-ivory-mute">No revisions recorded yet.</p>
          )}
        </aside>
      </div>
      <div className="wrap pb-16">
        <Discussion targetType="document" targetId={doc.id} path={path} />
      </div>
    </>
  );
}
