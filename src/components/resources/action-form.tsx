"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { FormMessage, SubmitButton } from "@/components/ui/form";
import { initialActionState, type ActionState } from "@/lib/action";
import { cn } from "@/lib/utils";

/** Generic client form bound to a server action returning ActionState. Resets on success. */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel,
  className,
  reset = true,
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  className?: string;
  reset?: boolean;
}) {
  const [state, formAction] = useActionState(action, initialActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && reset) ref.current?.reset();
  }, [state, reset]);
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
