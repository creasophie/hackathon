import { Card } from "@/components/ui";
import { Field, Input, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/programme/action-form";
import { getContent, type ContentKey } from "@/lib/content";
import { getCurrentUser, isSteward } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { saveContent } from "@/app/content-actions";

/** A block of explanatory copy that organisers can edit in place. Paragraphs are separated by blank lines. */
export async function EditableContent({ contentKey, path }: { contentKey: ContentKey; path: string }) {
  const [c, user] = await Promise.all([getContent(contentKey), getCurrentUser()]);
  return (
    <div className="grid gap-4">
      <h2 className="display text-[clamp(1.8rem,3.6vw,2.6rem)]">{c.title}</h2>
      <div className="grid max-w-3xl gap-4 text-lg leading-relaxed text-ivory-dim">
        {c.body.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
      </div>
      {c.updatedAt ? <p className="text-xs text-ivory-mute">Last edited {formatDate(c.updatedAt)}{c.editor ? ` by ${c.editor}` : ""}</p> : null}
      {isSteward(user) ? (
        <Card className="max-w-3xl">
          <details>
            <summary className="cursor-pointer text-sm font-medium">Edit this text (organisers)</summary>
            <div className="mt-4">
              <ActionForm action={saveContent} submitLabel="Save text" resetOnSuccess={false}>
                <input type="hidden" name="key" value={contentKey} />
                <input type="hidden" name="path" value={path} />
                <Field label="Title" htmlFor={`${contentKey}-title`}><Input id={`${contentKey}-title`} name="title" required maxLength={160} defaultValue={c.title} /></Field>
                <Field label="Text" htmlFor={`${contentKey}-body`} hint="Leave a blank line between paragraphs."><Textarea id={`${contentKey}-body`} name="body" required rows={10} maxLength={8000} defaultValue={c.body} /></Field>
              </ActionForm>
            </div>
          </details>
        </Card>
      ) : null}
    </div>
  );
}
