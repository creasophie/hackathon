import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sketch, type SketchName } from "@/components/sketch/sketch";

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
  sketch,
  sketchWidth = 220,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  art?: string;
  artAlt?: string;
  sketch?: SketchName;
  sketchWidth?: number;
  children?: ReactNode;
}) {
  return (
    <header className="relative isolate overflow-hidden border-b-2 border-ivory">
      {art ? (
        <div className="absolute inset-0 -z-10">
          <Image src={art} alt={artAlt} fill priority sizes="100vw" className="object-cover opacity-20" />
        </div>
      ) : null}
      <div className="wrap pt-28 pb-10 sm:pt-36 sm:pb-14">
        {eyebrow ? <p className="eyebrow mb-6">{eyebrow}</p> : null}
        <h1 className="display rise max-w-[18ch] text-[clamp(2.4rem,8vw,7.5rem)]">{title}</h1>
        {lede ? <div className="mt-6 max-w-2xl text-lg leading-snug text-ivory-dim sm:text-xl">{lede}</div> : null}
        {actions ? <div className="mt-8 flex flex-wrap gap-3">{actions}</div> : null}
        {children}
      </div>
      {sketch ? <Sketch name={sketch} width={sketchWidth} className="abs right-[5%] top-[22%] hidden sm:block" /> : null}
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
            {title ? <h2 className="display text-[clamp(1.8rem,4vw,3.4rem)]">{title}</h2> : null}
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
        "grid place-items-center gap-3 border-2 border-dashed border-ivory px-6 py-12 text-center",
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
    <div className="border-t-2 border-ivory pt-4 pb-2">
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
            "shrink-0 border-2 border-transparent px-4 py-2 mono-label transition",
            t.href === active ? "bg-ivory text-ink" : "text-ivory hover:border-ivory",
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
    <div className={cn("h-2 w-full overflow-hidden border border-ivory", className)} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full transition-[width] duration-700 ease-[var(--ease)]" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}
