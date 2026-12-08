"use client";

import { Field, Input, Textarea } from "@/components/ui/form";
import { ActionForm } from "@/components/programme/action-form";
import { offerExpertise, suggestSpeaker, updateExpert } from "@/app/programme/actions";

type ExpertDefaults = { affiliation?: string | null; expertise?: string; talkTitle?: string | null; context?: string | null; link?: string | null };

function ExpertFields({ d = {}, prefix }: { d?: ExpertDefaults; prefix: string }) {
  return (
    <>
      <Field label="Expertise" htmlFor={`${prefix}-exp`} hint="In a few words.">
        <Input id={`${prefix}-exp`} name="expertise" required maxLength={300} defaultValue={d.expertise ?? ""} placeholder="e.g. ceasefire negotiation, impact finance" />
      </Field>
      <Field label="Organisation (optional)" htmlFor={`${prefix}-aff`}>
        <Input id={`${prefix}-aff`} name="affiliation" maxLength={160} defaultValue={d.affiliation ?? ""} />
      </Field>
      <Field label="A three-minute opening (optional)" htmlFor={`${prefix}-talk`} hint="The concrete problem or insight that could open the hackathon.">
        <Input id={`${prefix}-talk`} name="talkTitle" maxLength={200} defaultValue={d.talkTitle ?? ""} />
      </Field>
      <Field label="Context for the groups (optional)" htmlFor={`${prefix}-ctx`} hint="What should people know before they start? It is also given to the Lab AI as background.">
        <Textarea id={`${prefix}-ctx`} name="context" rows={4} maxLength={3000} defaultValue={d.context ?? ""} />
      </Field>
      <Field label="Link (optional)" htmlFor={`${prefix}-link`}>
        <Input id={`${prefix}-link`} name="link" type="url" placeholder="https://" defaultValue={d.link ?? ""} />
      </Field>
    </>
  );
}

export function OfferExpertiseForm({ affiliation }: { affiliation?: string | null }) {
  return (
    <ActionForm action={offerExpertise} submitLabel="Add me as an expert" pendingLabel="Saving…">
      <ExpertFields prefix="me" d={{ affiliation }} />
    </ActionForm>
  );
}

export function SuggestExpertForm() {
  return (
    <ActionForm action={suggestSpeaker} submitLabel="Suggest" pendingLabel="Sending…">
      <Field label="Name" htmlFor="sg-name">
        <Input id="sg-name" name="name" required maxLength={120} />
      </Field>
      <ExpertFields prefix="sg" />
      <Field label="Why them? (optional)" htmlFor="sg-why">
        <Textarea id="sg-why" name="why" rows={2} maxLength={1000} />
      </Field>
    </ActionForm>
  );
}

export function EditExpertForm({ id, d }: { id: string; d: ExpertDefaults }) {
  return (
    <ActionForm action={updateExpert} submitLabel="Save" pendingLabel="Saving…" resetOnSuccess={false}>
      <input type="hidden" name="id" value={id} />
      <ExpertFields prefix="ed" d={d} />
    </ActionForm>
  );
}
