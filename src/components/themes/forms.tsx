"use client";

import { useActionState, useEffect, useRef } from "react";
import { Field, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import { DISCIPLINES } from "@/lib/taxonomy";
import { curateTheme, suggestTheme } from "@/app/programme/actions";

type Option = { id: string; title: string };

/** The low-threshold form: a title and one or two sentences are enough. */
export function SuggestThemeForm({ parents, defaultParent, canShowName = true, defaultCredit = false }: { parents: Option[]; defaultParent?: string; canShowName?: boolean; defaultCredit?: boolean }) {
  const [state, action] = useActionState(suggestTheme, initialActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  const e = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="grid gap-5">
      <Field label="Theme, problem or challenge" htmlFor="st-title" error={e.title}>
        <Input id="st-title" name="title" required maxLength={140} placeholder="e.g. Ceasefires collapse because nobody trusts the monitoring" />
      </Field>
      <Field label="What is the problem or opportunity?" htmlFor="st-desc" hint="One or two sentences is plenty. It does not need to be a finished question." error={e.description}>
        <Textarea id="st-desc" name="description" required rows={3} maxLength={1200} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Field (optional)" htmlFor="st-disc" error={e.discipline}>
          <Select id="st-disc" name="discipline" defaultValue="">
            <option value="">Not sure</option>
            {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
        </Field>
        {parents.length ? (
          <Field label="Part of an existing theme? (optional)" htmlFor="st-parent" error={e.parentId}>
            <Select id="st-parent" name="parentId" defaultValue={defaultParent ?? ""}>
              <option value="">No, it stands on its own</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
          </Field>
        ) : null}
      </div>
      <Field label="Expertise you could bring, or that it needs (optional)" htmlFor="st-exp">
        <Input id="st-exp" name="expertise" maxLength={600} placeholder="e.g. I negotiated ceasefires; it needs people who know sensor data" />
      </Field>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="creditName" defaultChecked={canShowName && defaultCredit} disabled={!canShowName} className="mt-1.5 size-4 accent-[var(--signal)]" />
        <span>
          Put my name with this idea.
          <span className="block text-sm text-ivory-mute">
            {canShowName ? "Otherwise it is shown as shared by the community." : "Your profile shows expertise only, so your name stays hidden."}
          </span>
        </span>
      </label>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sharing…">Share it</SubmitButton>
      </div>
    </form>
  );
}

/** Organisers: select or park, group under a theme, set the field, leave a visible note. */
export function CurateThemeForm({
  theme,
  parents,
}: {
  theme: { id: string; status: string; parentId: string | null; discipline: string | null; curatorNote: string | null; tagline: string | null };
  parents: Option[];
}) {
  const [state, action] = useActionState(curateTheme, initialActionState);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="id" value={theme.id} />
      <Field label="Status" htmlFor="ct-status">
        <Select id="ct-status" name="status" defaultValue={theme.status}>
          <option value="proposed">Under review</option>
          <option value="adopted">Selected for the hackathon</option>
          <option value="archived">Parked</option>
        </Select>
      </Field>
      <Field label="Group under" htmlFor="ct-parent">
        <Select id="ct-parent" name="parentId" defaultValue={theme.parentId ?? ""}>
          <option value="">Main theme (not grouped)</option>
          {parents.filter((p) => p.id !== theme.id).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </Select>
      </Field>
      <Field label="Field" htmlFor="ct-disc">
        <Select id="ct-disc" name="discipline" defaultValue={theme.discipline ?? ""}>
          <option value="">None</option>
          {DISCIPLINES.map((d) => <option key={d} value={d}>{d}</option>)}
        </Select>
      </Field>
      <Field label="One-line summary (optional)" htmlFor="ct-tag">
        <Input id="ct-tag" name="tagline" maxLength={200} defaultValue={theme.tagline ?? ""} />
      </Field>
      <Field label="Note from the organisers (visible)" htmlFor="ct-note">
        <Textarea id="ct-note" name="curatorNote" rows={3} maxLength={1000} defaultValue={theme.curatorNote ?? ""} />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton size="sm" pendingLabel="Saving…">Save review</SubmitButton>
      </div>
    </form>
  );
}
