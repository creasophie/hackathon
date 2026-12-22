"use client";

import { useActionState, useState } from "react";
import { Card } from "@/components/ui";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import { approveJoinRequestAction, declineJoinRequestAction } from "@/app/(people)/actions";

export type RequestView = {
  id: string;
  name: string;
  email: string;
  about: string | null;
  extra: string | null;
  showName: boolean;
  creditIdeas: boolean;
  when: string;
  fields: { name: string; color: string }[];
};

export function RequestCard({ r }: { r: RequestView }) {
  const [state, action] = useActionState(approveJoinRequestAction, initialActionState as Awaited<ReturnType<typeof approveJoinRequestAction>>);
  const [copied, setCopied] = useState(false);
  return (
    <Card className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="display text-[clamp(1.3rem,2.2vw,2rem)]">{r.name}</p>
        <p className="mono-label">{r.email} · {r.when}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {r.fields.map((f) => (
          <span key={f.name} className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ring-2 ring-inset ring-ivory">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: f.color }} />
            {f.name}
          </span>
        ))}
      </div>
      {r.about ? <p className="whitespace-pre-line">{r.about}</p> : null}
      {r.extra ? <p className="whitespace-pre-line text-ivory-dim">{r.extra}</p> : null}
      <p className="mono-label">
        Appears {r.showName ? "with name and expertise" : "with expertise only"} · {r.creditIdeas ? "credit for ideas: yes" : "credit for ideas: no"}
      </p>
      {state.ok ? (
        <div className="grid gap-2">
          <FormMessage state={state} />
          {state.link ? (
            <div className="flex flex-wrap items-center gap-2">
              <input readOnly value={state.link} aria-label="Invitation link" className="min-w-0 flex-1 border-2 border-ivory bg-transparent px-3 py-2 font-mono text-xs" onFocus={(ev) => ev.currentTarget.select()} />
              <button type="button" className="border-2 border-ivory px-4 py-2 text-sm" onClick={() => navigator.clipboard?.writeText(state.link!).then(() => setCopied(true))}>
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <form action={action}>
            <input type="hidden" name="id" value={r.id} />
            <SubmitButton pendingLabel="Approving…">Approve and invite</SubmitButton>
          </form>
          <form action={declineJoinRequestAction}>
            <input type="hidden" name="id" value={r.id} />
            <SubmitButton variant="secondary" pendingLabel="Declining…">Decline</SubmitButton>
          </form>
          {state.error ? <FormMessage state={state} /> : null}
        </div>
      )}
    </Card>
  );
}
