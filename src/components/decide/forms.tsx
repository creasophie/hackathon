"use client";

import { useActionState, useState } from "react";
import { Field, FormMessage, Input, Select, SubmitButton, Textarea } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import {
  createProposal,
  createStandalonePoll,
  moveProposal,
  submitIdea,
  takePosition,
  updateKeyDecision,
  votePoll,
} from "@/app/decide/actions";
import { cn } from "@/lib/utils";

export function ProposalForm({
  categories,
  keyDecisions,
  defaults,
}: {
  categories: readonly string[];
  keyDecisions: { key: string; label: string }[];
  defaults: { title?: string; body?: string; fromIdea?: string; resolvesKey?: string; category?: string };
}) {
  const [state, action] = useActionState(createProposal, initialActionState);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5">
      {defaults.fromIdea ? <input type="hidden" name="fromIdea" value={defaults.fromIdea} /> : null}
      <Field label="Title" htmlFor="title" error={fe.title}>
        <Input id="title" name="title" required defaultValue={defaults.title} placeholder="Hold the hackathon on…" />
      </Field>
      <Field label="Summary" htmlFor="summary" error={fe.summary} hint="One sentence that says what changes if this is accepted.">
        <Input id="summary" name="summary" required />
      </Field>
      <Field label="Proposal" htmlFor="body" error={fe.body} hint="Context, reasoning, trade-offs.">
        <Textarea id="body" name="body" rows={8} required defaultValue={defaults.body} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Category" htmlFor="category" error={fe.category}>
          <Select id="category" name="category" defaultValue={defaults.category ?? "other"}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Decision method" htmlFor="decisionMethod" error={fe.decisionMethod}>
          <Select id="decisionMethod" name="decisionMethod" defaultValue="consent">
            <option value="consent">Consent — passes unless reasoned objection</option>
            <option value="majority">Majority — support outweighs concerns</option>
            <option value="poll">Poll — options decided by vote</option>
          </Select>
        </Field>
        <Field label="Resolves key decision (optional)" htmlFor="resolvesKey">
          <Select id="resolvesKey" name="resolvesKey" defaultValue={defaults.resolvesKey ?? ""}>
            <option value="">— none —</option>
            {keyDecisions.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Value if accepted" htmlFor="resolvesValue" error={fe.resolvesValue} hint="Written into the key decision on acceptance.">
          <Input id="resolvesValue" name="resolvesValue" />
        </Field>
      </div>
      <Field label="Poll options (optional, one per line)" htmlFor="pollOptions" error={fe.pollOptions} hint="Creates a poll attached to this proposal.">
        <Textarea id="pollOptions" name="pollOptions" rows={3} />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Publishing…">Publish proposal</SubmitButton>
      </div>
    </form>
  );
}

const STANCE_LABEL: Record<string, string> = { support: "Support", neutral: "Neutral", concern: "Concern", object: "Object" };

export function PositionForm({ proposalId, current }: { proposalId: string; current?: { stance: string; reason: string | null } }) {
  const [state, action] = useActionState(takePosition, initialActionState);
  const [stance, setStance] = useState(current?.stance ?? "");
  const needsReason = stance === "concern" || stance === "object";
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="proposalId" value={proposalId} />
      <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <legend className="sr-only">Your position</legend>
        {Object.entries(STANCE_LABEL).map(([v, l]) => (
          <label key={v} className="cursor-pointer">
            <input type="radio" name="stance" value={v} checked={stance === v} onChange={() => setStance(v)} className="peer sr-only" />
            <span
              className={cn(
                "block rounded-[var(--radius-sm)] px-3 py-2.5 text-center text-sm ring-1 ring-inset ring-line transition peer-focus-visible:outline-2 peer-focus-visible:outline-lime",
                stance === v ? (v === "object" ? "bg-danger text-ink ring-danger" : v === "support" ? "bg-lime text-ink ring-lime" : "bg-ivory text-ink ring-ivory") : "text-ivory-dim hover:ring-line-strong",
              )}
            >
              {l}
            </span>
          </label>
        ))}
      </fieldset>
      <Field label={needsReason ? "Reason (required)" : "Reason (optional)"} htmlFor="reason" error={state.fieldErrors?.reason}>
        <Textarea id="reason" name="reason" rows={3} defaultValue={current?.reason ?? ""} required={needsReason} />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Saving…">{current ? "Update position" : "Take position"}</SubmitButton>
      </div>
    </form>
  );
}

export function MoveProposalForm({ proposalId, options }: { proposalId: string; options: string[] }) {
  const [state, action] = useActionState(moveProposal, initialActionState);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="proposalId" value={proposalId} />
      <Field label="Move to" htmlFor="status">
        <Select id="status" name="status">
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Outcome (required for accept/reject)" htmlFor="outcome" error={state.fieldErrors?.outcome}>
        <Textarea id="outcome" name="outcome" rows={3} />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton variant="secondary">Update status</SubmitButton>
      </div>
    </form>
  );
}

export function WithdrawForm({ proposalId }: { proposalId: string }) {
  const [state, action] = useActionState(moveProposal, initialActionState);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="proposalId" value={proposalId} />
      <input type="hidden" name="status" value="withdrawn" />
      <FormMessage state={state} />
      <SubmitButton variant="ghost" size="sm" pendingLabel="Withdrawing…">
        Withdraw my proposal
      </SubmitButton>
    </form>
  );
}

export function PollVoteForm({
  pollId,
  kind,
  options,
  myVotes,
  disabled,
}: {
  pollId: string;
  kind: string;
  options: { id: string; label: string }[];
  myVotes: Record<string, number>;
  disabled?: boolean;
}) {
  const [state, action] = useActionState(votePoll, initialActionState);
  const voted = Object.keys(myVotes).length > 0;
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="pollId" value={pollId} />
      <div className="grid gap-2">
        {options.map((o) =>
          kind === "ranked" ? (
            <label key={o.id} className="flex items-center justify-between gap-3 text-sm">
              <span>{o.label}</span>
              <Select name={`rank_${o.id}`} defaultValue={myVotes[o.id] ? String(myVotes[o.id]) : ""} className="w-28" aria-label={`Rank for ${o.label}`}>
                <option value="">—</option>
                {options.map((_, i) => (
                  <option key={i} value={i + 1}>
                    #{i + 1}
                  </option>
                ))}
              </Select>
            </label>
          ) : (
            <label key={o.id} className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type={kind === "multiple" ? "checkbox" : "radio"}
                name="option"
                value={o.id}
                defaultChecked={!!myVotes[o.id]}
                className="size-4 accent-[var(--signal)]"
              />
              {o.label}
            </label>
          ),
        )}
      </div>
      <FormMessage state={state} />
      {!disabled ? (
        <div>
          <SubmitButton size="sm" pendingLabel="Voting…">
            {voted ? "Change vote" : "Vote"}
          </SubmitButton>
        </div>
      ) : null}
    </form>
  );
}

export function PollCreateForm() {
  const [state, action] = useActionState(createStandalonePoll, initialActionState);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4" key={state.ok ? (state.id ?? state.message ?? "done") : "f"}>
      <Field label="Question" htmlFor="question" error={fe.question}>
        <Input id="question" name="question" required />
      </Field>
      <Field label="Description (optional)" htmlFor="description">
        <Textarea id="description" name="description" rows={2} />
      </Field>
      <Field label="Type" htmlFor="kind" error={fe.kind}>
        <Select id="kind" name="kind" defaultValue="single">
          <option value="single">Single choice</option>
          <option value="multiple">Multiple choice</option>
          <option value="ranked">Ranked (Borda count)</option>
        </Select>
      </Field>
      <Field label="Options (one per line)" htmlFor="options" error={fe.options}>
        <Textarea id="options" name="options" rows={4} required />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Creating…">Create poll</SubmitButton>
      </div>
    </form>
  );
}

export function IdeaForm() {
  const [state, action] = useActionState(submitIdea, initialActionState);
  return (
    <form action={action} className="grid gap-4">
      <Field label="Idea" htmlFor="title" error={state.fieldErrors?.title}>
        <Input id="title" name="title" required placeholder="What if we…" />
      </Field>
      <Field label="More detail (optional)" htmlFor="body">
        <Textarea id="body" name="body" rows={3} />
      </Field>
      <Field label="Tag" htmlFor="tag" hint="e.g. programme, venue, art, community">
        <Input id="tag" name="tag" defaultValue="general" />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sharing…">Share idea</SubmitButton>
      </div>
    </form>
  );
}

export function KeyDecisionForm({ k, value, status }: { k: string; value: string; status: string }) {
  const [state, action] = useActionState(updateKeyDecision, initialActionState);
  return (
    <form action={action} className="mt-3 grid gap-2">
      <input type="hidden" name="key" value={k} />
      <Input name="value" defaultValue={value} aria-label="Value" required />
      <div className="flex gap-2">
        <Select name="status" defaultValue={status} aria-label="Status" className="flex-1">
          <option value="open">open</option>
          <option value="proposed">proposed</option>
          <option value="decided">decided</option>
        </Select>
        <SubmitButton size="sm" variant="secondary">
          Save
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
