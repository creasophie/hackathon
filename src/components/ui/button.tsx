import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "lime";
export type ButtonSize = "sm" | "md" | "lg";

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 font-[800] uppercase tracking-[0.02em] [font-stretch:112.5%] font-[family-name:var(--font-head)] transition-all duration-300 ease-[var(--ease)] disabled:opacity-50 disabled:pointer-events-none select-none text-center max-w-full",
    size === "sm" && "min-h-8 py-1.5 px-3.5 text-[0.72rem]",
    size === "md" && "min-h-10 py-2 px-5 text-[0.8rem]",
    size === "lg" && "min-h-13 py-3 px-7 text-[0.95rem]",
    variant === "primary" && "bg-signal text-ink hover:bg-ivory",
    variant === "lime" && "bg-lime text-ink hover:bg-ivory hover:-translate-y-px",
    variant === "secondary" && "text-ivory ring-2 ring-inset ring-ivory hover:bg-ivory hover:text-ink",
    variant === "ghost" && "text-ivory-dim hover:text-ivory hover:bg-ivory/6",
    variant === "danger" && "bg-danger/12 text-danger ring-1 ring-inset ring-danger/40 hover:bg-danger/20",
    extra,
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

type LinkButtonProps = ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize };

export function LinkButton({ variant, size, className, ...props }: LinkButtonProps) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}
