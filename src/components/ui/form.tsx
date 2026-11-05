"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button";
import type { ActionState } from "@/lib/action";

const fieldBase =
  "w-full rounded-[var(--radius-sm)] bg-ink-2 px-3.5 py-2.5 text-[0.95rem] text-ivory placeholder:text-ivory-mute ring-1 ring-inset ring-line outline-none transition focus:ring-2 focus:ring-signal/70";

export function Field({
  label,
  hint,
  error,
  children,
  className,
  htmlFor,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ivory">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-ivory-mute">{hint}</p> : null}
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldBase, className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(fieldBase, "resize-y leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(fieldBase, "appearance-none bg-[length:12px] pr-9", className)} {...props}>
      {children}
    </select>
  );
}

/** Submit button that shows a pending state automatically inside a <form action>. */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  variant = "primary",
  size = "md",
  className,
  ...rest
}: ComponentProps<"button"> & { pendingLabel?: string; variant?: ButtonVariant; size?: ButtonSize }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass(variant, size, className)} {...rest}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Renders the error / success message from an ActionState. */
export function FormMessage({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-[var(--radius-sm)] bg-danger/10 px-3 py-2 text-sm text-danger ring-1 ring-inset ring-danger/30">
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p role="status" className="rounded-[var(--radius-sm)] bg-lime/10 px-3 py-2 text-sm text-lime ring-1 ring-inset ring-lime/30">
        {state.message}
      </p>
    );
  }
  return null;
}

/** Pill-style multi-select checkbox group. Values submit under `name` (use formData.getAll). */
export function ChipGroup({
  name,
  options,
  defaultValue = [],
}: {
  name: string;
  options: readonly string[];
  defaultValue?: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <label key={opt} className="cursor-pointer">
          <input type="checkbox" name={name} value={opt} defaultChecked={defaultValue.includes(opt)} className="peer sr-only" />
          <span className="inline-block rounded-full px-3 py-1.5 text-[0.8rem] text-ivory-dim ring-1 ring-inset ring-line transition peer-checked:bg-signal peer-checked:text-ink peer-checked:ring-signal peer-focus-visible:outline-2 peer-focus-visible:outline-lime hover:ring-line-strong">
            {opt.replace(/_/g, " ")}
          </span>
        </label>
      ))}
    </div>
  );
}
