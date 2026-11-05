"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/action";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { cn } from "@/lib/utils";

/** Generic form wrapper around a server action returning ActionState. Resets on success. */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  className,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, {} as ActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className={cn("grid gap-4", className)}>
      {children}
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
