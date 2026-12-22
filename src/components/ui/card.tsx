import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("border-2 border-ivory p-5 sm:p-6", className)}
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
        "group block border-2 border-ivory p-5 sm:p-6 transition-colors duration-200 hover:bg-ivory hover:text-ink [&_*]:transition-colors hover:[&_p]:!text-ink hover:[&_h2]:!text-ink hover:[&_h3]:!text-ink",
        className,
      )}
    >
      {children}
    </Link>
  );
}
