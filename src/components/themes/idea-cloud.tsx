"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DISCIPLINE_COLOR, DISCIPLINES, UNSPECIFIED, type Discipline } from "@/lib/taxonomy";

export type CloudIdea = {
  id: string;
  slug: string;
  title: string;
  text: string;
  field: Discipline | null;
  submitter: string | null;
  experts: string[];
  votes: number;
  selected: boolean;
  sub: boolean;
};

/** Stable pseudo-random order so the cloud looks scattered but does not jump between renders. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Every theme and problem the community shared, as one colour-coded cloud on the night sky.
 * Colour = field (with the legend doubling as a filter), size = support. Search by keyword,
 * filter by who shared it. The list view on the same page is the plain-text alternative.
 */
export function IdeaCloud({ ideas }: { ideas: CloudIdea[] }) {
  const [q, setQ] = useState("");
  const [field, setField] = useState<Discipline | "none" | null>(null);
  const [who, setWho] = useState("");

  const submitters = useMemo(() => [...new Set(ideas.map((i) => i.submitter).filter(Boolean) as string[])].sort(), [ideas]);
  const fieldsPresent = useMemo(() => DISCIPLINES.filter((d) => ideas.some((i) => i.field === d)), [ideas]);
  const hasUnspecified = ideas.some((i) => !i.field);
  const maxVotes = Math.max(1, ...ideas.map((i) => i.votes));
  const ordered = useMemo(() => [...ideas].sort((a, b) => hash(a.id) - hash(b.id)), [ideas]);

  const needle = q.trim().toLowerCase();
  const matches = (i: CloudIdea) =>
    (!needle || `${i.title} ${i.text} ${i.experts.join(" ")}`.toLowerCase().includes(needle)) &&
    (!field || (field === "none" ? !i.field : i.field === field)) &&
    (!who || i.submitter === who);
  const shown = ordered.filter(matches).length;

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ring-1 ring-inset transition ${
      active ? "bg-sky-fg text-sky-bg ring-sky-fg" : "text-sky-fg-dim ring-sky-line hover:text-sky-fg"
    }`;

  return (
    <figure className="sky overflow-hidden rounded-[var(--radius)]">
      <div className="grid gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="cloud-q">Search themes</label>
          <input
            id="cloud-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a keyword…"
            className="min-w-0 flex-1 rounded-full bg-transparent px-3.5 py-1.5 text-sm text-sky-fg ring-1 ring-inset ring-sky-line placeholder:text-sky-fg-dim focus:outline-none focus:ring-sky-fg sm:max-w-xs"
          />
          {submitters.length > 1 ? (
            <>
              <label className="sr-only" htmlFor="cloud-who">Shared by</label>
              <select
                id="cloud-who"
                value={who}
                onChange={(e) => setWho(e.target.value)}
                className="rounded-full bg-sky-bg px-3 py-1.5 text-sm text-sky-fg ring-1 ring-inset ring-sky-line"
              >
                <option value="">Shared by anyone</option>
                {submitters.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </>
          ) : null}
          <span className="font-mono text-xs text-sky-fg-dim" aria-live="polite">
            {shown}/{ideas.length}
          </span>
        </div>
        <div role="group" aria-label="Filter by field" className="flex flex-wrap gap-1.5">
          {fieldsPresent.map((d) => (
            <button key={d} type="button" aria-pressed={field === d} onClick={() => setField(field === d ? null : d)} className={chip(field === d)}>
              <span aria-hidden className="size-2 rounded-full" style={{ background: DISCIPLINE_COLOR[d].dark }} />
              {d}
            </button>
          ))}
          {hasUnspecified ? (
            <button type="button" aria-pressed={field === "none"} onClick={() => setField(field === "none" ? null : "none")} className={chip(field === "none")}>
              <span aria-hidden className="size-2 rounded-full" style={{ background: UNSPECIFIED.dark }} />
              No field yet
            </button>
          ) : null}
        </div>
      </div>

      <ul className="flex min-h-56 flex-wrap content-center items-center justify-center gap-x-4 gap-y-3 px-4 py-10 sm:px-10 sm:py-14" aria-label="Themes">
        {ordered.map((i) => {
          const on = matches(i);
          const color = i.field ? DISCIPLINE_COLOR[i.field].dark : UNSPECIFIED.dark;
          const size = 0.85 + (i.votes / maxVotes) * 0.75 + (i.selected ? 0.15 : 0) - (i.sub ? 0.1 : 0);
          return (
            <li key={i.id} className={`transition-opacity ${on ? "" : "pointer-events-none opacity-15"}`} aria-hidden={on ? undefined : true}>
              <Link
                href={`/themes/${i.slug}`}
                tabIndex={on ? undefined : -1}
                title={[i.field ?? "No field yet", i.submitter ? `shared by ${i.submitter}` : null, i.votes ? `${i.votes} support` : null].filter(Boolean).join(" · ")}
                className="group inline-flex max-w-[22rem] items-baseline gap-2 rounded-full px-1 leading-tight text-sky-fg outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-sky-fg"
                style={{ fontSize: `${size}rem` }}
              >
                <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ background: color, width: "0.55em", height: "0.55em", boxShadow: `0 0 0.8em ${color}` }} />
                <span className={i.selected ? "font-medium underline decoration-sky-line underline-offset-4" : ""}>{i.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown === 0 ? <p className="-mt-6 pb-6 text-center text-sm text-sky-fg-dim">Nothing matches. Clear a filter.</p> : null}
      <figcaption className="border-t border-sky-line px-4 py-3 text-xs text-sky-fg-dim sm:px-6">
        Colour shows the field, size shows support, underlined themes are selected for the day.
      </figcaption>
    </figure>
  );
}
