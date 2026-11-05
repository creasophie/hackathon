import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Standard page header. Pass `art` (an artwork image src from src/content/artworks.ts)
 * to place a curated artwork behind the title.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
  art,
  artAlt = "",
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  art?: string;
  artAlt?: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate overflow-hidden border-b border-line">
      {art ? (
        <div className="absolute inset-0 -z-10">
          <Image src={art} alt={artAlt} fill priority sizes="100vw" className="kenburns object-cover opacity-55" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
        </div>
      ) : (
        <div className="absolute inset-0 -z-10 aurora" aria-hidden />
      )}
      <div className="wrap pt-28 pb-10 sm:pt-40 sm:pb-16">
        {eyebrow ? <p className="eyebrow mb-4">{eyebrow}</p> : null}
        <h1 className="display rise max-w-5xl text-[clamp(2.6rem,8vw,6.5rem)] leading-[0.92]">{title}</h1>
        {lede ? <div className="mt-5 max-w-2xl text-lg leading-relaxed text-ivory-dim">{lede}</div> : null}
        {actions ? <div className="mt-8 flex flex-wrap gap-3">{actions}</div> : null}
        {children}
      </div>
    </header>
  );
}

export function Section({
  title,
  eyebrow,
  actions,
  children,
  className,
  id,
}: {
  title?: ReactNode;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("wrap py-10 sm:py-14", className)}>
      {title || actions ? (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
            {title ? <h2 className="display text-[clamp(1.8rem,3.6vw,2.8rem)]">{title}</h2> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid place-items-center gap-3 rounded-[var(--radius)] border border-dashed border-line-strong px-6 py-12 text-center",
        className,
      )}
    >
      <p className="display text-2xl">{title}</p>
      {body ? <div className="max-w-md text-sm text-ivory-dim">{body}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, hint, accent }: { label: string; value: ReactNode; hint?: ReactNode; accent?: string }) {
  return (
    <div className="rounded-[var(--radius)] bg-gradient-to-b from-ink-2 to-ink-1 p-5 ring-1 ring-inset ring-line">
      <p className="eyebrow">{label}</p>
      <p className="display mt-2 text-5xl" style={accent ? { color: accent } : undefined}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ivory-mute">{hint}</p> : null}
    </div>
  );
}

/** Link-based tabs (server-friendly). `active` is the href of the current tab. */
export function Tabs({ items, active }: { items: { href: string; label: string; count?: number }[]; active: string }) {
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1" aria-label="Sections">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === active ? "page" : undefined}
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm transition",
            t.href === active ? "bg-ivory text-ink" : "text-ivory-dim hover:bg-ivory/8 hover:text-ivory",
          )}
        >
          {t.label}
          {t.count != null ? <span className="ml-1.5 font-mono text-xs opacity-60">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Horizontal progress bar 0..1 */
export function Progress({ value, className, color = "var(--signal)" }: { value: number; className?: string; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ivory/10", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-[var(--ease)]" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}
