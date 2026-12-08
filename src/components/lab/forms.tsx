"use client";

import { useActionState, useRef, useState } from "react";
import { Field, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import { METHOD_STAGES, STAGE_INFO } from "@/lib/taxonomy";
import { ActionForm } from "@/components/programme/action-form";
import { addDirection, createConversation, generateWithAI, importReply, updateDirection, updateSummary, updateTranscript } from "@/app/lab/actions";

type Option = { id: string; title: string };

/** Transcript textarea with a file picker that reads .txt / .md / .vtt / .srt locally (nothing is uploaded). */
function TranscriptInput({ defaultValue = "", error }: { defaultValue?: string; error?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [source, setSource] = useState<"typed" | "file">("typed");
  const [note, setNote] = useState<string | null>(null);
  return (
    <Field label="Transcript" htmlFor="tr-text" hint="Paste the transcript, or load a text file exported from your recording or transcription app." error={error}>
      <input type="hidden" name="transcriptSource" value={source} />
      <input
        type="file"
        accept=".txt,.md,.vtt,.srt,text/plain,text/markdown"
        aria-label="Load transcript file"
        className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink-2 file:px-3 file:py-1.5 file:text-sm file:text-ivory"
        onChange={async (e) => {
          const f = e.currentTarget.files?.[0];
          if (!f || !ref.current) return;
          if (f.size > 2_000_000) return setNote("That file is too large (max 2 MB of text).");
          ref.current.value = await f.text();
          setSource("file");
          setNote(`Loaded ${f.name}. Check it, then save.`);
        }}
      />
      {note ? <p className="text-xs text-ivory-mute">{note}</p> : null}
      <Textarea ref={ref} id="tr-text" name="transcript" rows={12} defaultValue={defaultValue} className="font-mono text-xs" onInput={() => setSource("typed")} />
    </Field>
  );
}

export function NewConversationForm({ themes, groups, defaultTheme }: { themes: Option[]; groups: Option[]; defaultTheme?: string }) {
  const [state, action] = useActionState(createConversation, initialActionState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5">
      <Field label="Title" htmlFor="cv-title" error={e.title}>
        <Input id="cv-title" name="title" required maxLength={160} placeholder="e.g. Group 3 · trust in ceasefire monitoring" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Theme" htmlFor="cv-theme">
          <Select id="cv-theme" name="themeId" defaultValue={defaultTheme ?? ""}>
            <option value="">None</option>
            {themes.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        </Field>
        <Field label="Group" htmlFor="cv-group">
          <Select id="cv-group" name="groupId" defaultValue="">
            <option value="">No group</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </Select>
        </Field>
        <Field label="Stage" htmlFor="cv-stage">
          <Select id="cv-stage" name="stage" defaultValue="experiment">
            {METHOD_STAGES.map((s) => <option key={s} value={s}>{STAGE_INFO[s].label}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="What does the group want to achieve? (optional)" htmlFor="cv-obj" hint="Given to the AI as context.">
        <Textarea id="cv-obj" name="objectives" rows={2} maxLength={2000} />
      </Field>
      <TranscriptInput error={e.transcript} />
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Creating…">Create conversation</SubmitButton>
      </div>
    </form>
  );
}

export function TranscriptForm({ id, transcript, objectives }: { id: string; transcript: string; objectives: string | null }) {
  return (
    <ActionForm action={updateTranscript} submitLabel="Save transcript" pendingLabel="Saving…" resetOnSuccess={false}>
      <input type="hidden" name="id" value={id} />
      <Field label="What does the group want to achieve?" htmlFor="tr-obj">
        <Textarea id="tr-obj" name="objectives" rows={2} maxLength={2000} defaultValue={objectives ?? ""} />
      </Field>
      <TranscriptInput defaultValue={transcript} />
    </ActionForm>
  );
}

export function GenerateButton({ id, again }: { id: string; again: boolean }) {
  const [state, action] = useActionState(generateWithAI, initialActionState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <div>
        <SubmitButton pendingLabel="Reading the conversation… (this can take a minute)">{again ? "Ask the AI for more directions" : "Summarise and suggest directions"}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

/** For groups without a connected AI: copy a ready-made prompt into their own AI tool, paste the answer back. */
export function OwnAiPanel({ id, prompt }: { id: string; prompt: string }) {
  const [copied, setCopied] = useState(false);
  const [state, action] = useActionState(importReply, initialActionState);
  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <p className="text-sm font-medium">1 · Copy this prompt into your AI (Claude, or any other)</p>
        <textarea readOnly value={prompt} rows={6} aria-label="Prompt for your AI" className="w-full rounded-[var(--radius-sm)] bg-ink-2 p-3 font-mono text-xs ring-1 ring-inset ring-line" />
        <div>
          <button type="button" className="rounded-full bg-ivory/8 px-4 py-2 text-sm ring-1 ring-inset ring-line-strong" onClick={() => navigator.clipboard?.writeText(prompt).then(() => setCopied(true))}>
            {copied ? "Copied" : "Copy prompt"}
          </button>
        </div>
      </div>
      <form action={action} className="grid gap-3">
        <input type="hidden" name="id" value={id} />
        <Field label="2 · Paste the AI's answer" htmlFor="own-reply">
          <Textarea id="own-reply" name="reply" rows={6} required className="font-mono text-xs" />
        </Field>
        <Field label="Which AI did you use? (optional)" htmlFor="own-model">
          <Input id="own-model" name="model" maxLength={80} placeholder="e.g. Claude" />
        </Field>
        <FormMessage state={state} />
        <div>
          <SubmitButton variant="secondary" pendingLabel="Importing…">Import answer</SubmitButton>
        </div>
      </form>
    </div>
  );
}

export function SummaryForm({ id, summary, insights }: { id: string; summary: string | null; insights: { insights: string[]; challenges: string[]; opportunities: string[]; questions: string[] } | null }) {
  const lines = (a?: string[]) => (a ?? []).join("\n");
  return (
    <ActionForm action={updateSummary} submitLabel="Save corrections" pendingLabel="Saving…" resetOnSuccess={false}>
      <input type="hidden" name="id" value={id} />
      <Field label="Summary" htmlFor="sm-sum"><Textarea id="sm-sum" name="summary" rows={4} defaultValue={summary ?? ""} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Insights" htmlFor="sm-ins" hint="One per line."><Textarea id="sm-ins" name="insights" rows={4} defaultValue={lines(insights?.insights)} /></Field>
        <Field label="Challenges" htmlFor="sm-ch" hint="One per line."><Textarea id="sm-ch" name="challenges" rows={4} defaultValue={lines(insights?.challenges)} /></Field>
        <Field label="Opportunities" htmlFor="sm-op" hint="One per line."><Textarea id="sm-op" name="opportunities" rows={4} defaultValue={lines(insights?.opportunities)} /></Field>
        <Field label="Open questions" htmlFor="sm-q" hint="One per line."><Textarea id="sm-q" name="questions" rows={4} defaultValue={lines(insights?.questions)} /></Field>
      </div>
    </ActionForm>
  );
}

export function AddDirectionForm({ id }: { id: string }) {
  return (
    <ActionForm action={addDirection} submitLabel="Add direction" pendingLabel="Adding…">
      <input type="hidden" name="id" value={id} />
      <Field label="Title" htmlFor="ad-title"><Input id="ad-title" name="title" required maxLength={200} /></Field>
      <Field label="What would it be?" htmlFor="ad-sum"><Textarea id="ad-sum" name="summary" required rows={3} maxLength={2000} /></Field>
    </ActionForm>
  );
}

export function EditDirectionForm({ d }: { d: { id: string; title: string; summary: string; rationale: string | null } }) {
  return (
    <ActionForm action={updateDirection} submitLabel="Save" pendingLabel="Saving…" resetOnSuccess={false}>
      <input type="hidden" name="directionId" value={d.id} />
      <Field label="Title" htmlFor={`ed-t-${d.id}`}><Input id={`ed-t-${d.id}`} name="title" required maxLength={200} defaultValue={d.title} /></Field>
      <Field label="What would it be?" htmlFor={`ed-s-${d.id}`}><Textarea id={`ed-s-${d.id}`} name="summary" required rows={3} defaultValue={d.summary} /></Field>
      <Field label="Why" htmlFor={`ed-r-${d.id}`}><Textarea id={`ed-r-${d.id}`} name="rationale" rows={2} defaultValue={d.rationale ?? ""} /></Field>
    </ActionForm>
  );
}
