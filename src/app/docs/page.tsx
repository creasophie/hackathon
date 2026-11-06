import Link from "next/link";
import { docExcerpt } from "@/components/organise/doc-body";
import { Badge, Card, EmptyState, PageHeader, Section } from "@/components/ui";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/organise/action-form";
import { pickArtwork } from "@/content/artworks";
import { createDoc } from "./actions";
import { DOC_KINDS, getDocuments, getWorkstreams } from "@/lib/organise";
import { getCurrentUser } from "@/lib/session";
import { humanize, timeAgo } from "@/lib/utils";

export const metadata = { title: "Docs" };

export default async function DocsPage() {
  const [viewer, docs, streams] = await Promise.all([getCurrentUser(), getDocuments(), getWorkstreams()]);
  return (
    <>
      <PageHeader eyebrow="Docs" title="Shared documentation" lede="Guides, plans, minutes and decision records. Any member can edit; every change is kept." art={pickArtwork("docs", "archive")?.src} />
      <Section>
        {docs.length ? (
          <ul className="grid gap-3">
            {docs.map((d) => (
              <li key={d.id}>
                <Link href={`/docs/${d.slug}`} className="grid gap-1 rounded-[var(--radius)] bg-ink-1 p-5 ring-1 ring-inset ring-line transition hover:bg-ink-2 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="display text-2xl">{d.title}</p>
                    <p className="line-clamp-1 text-sm text-ivory-dim">{docExcerpt(d.body)}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-ivory-mute">
                    <Badge tone="cyan">{humanize(d.kind)}</Badge>
                    {d.wsTitle ? <span>{d.wsTitle}</span> : null}
                    <span>updated {timeAgo(d.updatedAt)}{d.editor ? ` by ${d.editor}` : ""}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No docs yet" body="Write down what you know so others can build on it." action={<a href="#new" className="text-signal underline">Write the first doc</a>} />
        )}
      </Section>
      <Section id="new" title="New doc" className="max-w-3xl">
        {viewer ? (
          <Card>
            <ActionForm action={createDoc} submitLabel="Create doc" pendingLabel="Creating…">
              <Field label="Title" htmlFor="d-title">
                <Input id="d-title" name="title" required minLength={3} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kind" htmlFor="d-kind">
                  <Select id="d-kind" name="kind" defaultValue="knowledge">
                    {DOC_KINDS.map((k) => (
                      <option key={k} value={k}>{humanize(k)}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Workstream" htmlFor="d-ws">
                  <Select id="d-ws" name="workstreamId" defaultValue="">
                    <option value="">None</option>
                    {streams.map((w) => (
                      <option key={w.id} value={w.id}>{w.title}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Body" htmlFor="d-body" hint="Plain text; blank lines separate paragraphs, lines starting with # become headings.">
                <Textarea id="d-body" name="body" rows={10} />
              </Field>
            </ActionForm>
          </Card>
        ) : (
          <EmptyState title="Share what you know" body="Sign in to write docs." action={<Link href="/login?next=/docs" className="text-signal underline">Sign in</Link>} />
        )}
      </Section>
    </>
  );
}
