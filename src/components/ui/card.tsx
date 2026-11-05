import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-[var(--radius)] bg-gradient-to-b from-ink-2/70 to-ink-1 ring-1 ring-inset ring-line p-5 sm:p-6", className)}
      {...props}
    />
  );
}

/** A whole-card link with hover lift. */
export function CardLink({ className, href, children }: { className?: string; href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group block rounded-[var(--radius)] bg-ink-1 ring-1 ring-inset ring-line p-5 sm:p-6 transition-all duration-300 ease-[var(--ease)] hover:ring-signal/40 hover:bg-ink-2 hover:-translate-y-0.5 hover:shadow-[0_20px_60px_-30px_rgba(255,91,31,0.5)]",
        className,
      )}
    >
      {children}
    </Link>
  );
}
