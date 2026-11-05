import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "lime";
export type ButtonSize = "sm" | "md" | "lg";

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-300 ease-[var(--ease)] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap select-none",
    size === "sm" && "h-8 px-3.5 text-[0.8rem]",
    size === "md" && "h-10 px-5 text-[0.9rem]",
    size === "lg" && "h-13 px-7 text-base",
    variant === "primary" && "bg-signal text-ink hover:bg-ivory hover:-translate-y-px",
    variant === "lime" && "bg-lime text-ink hover:bg-ivory hover:-translate-y-px",
    variant === "secondary" && "bg-ivory/8 text-ivory ring-1 ring-inset ring-line-strong hover:bg-ivory/14",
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
