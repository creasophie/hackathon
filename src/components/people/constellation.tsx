"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DISCIPLINE_COLOR,
  DISCIPLINES,
  PARTICIPATION_ROLES,
  ROLE_INFO,
  UNSPECIFIED,
  type Discipline,
  type ParticipationRole,
} from "@/lib/taxonomy";

export type StarPerson = {
  id: string;
  name: string;
  handle: string;
  organisation: string | null;
  roles: ParticipationRole[];
  disciplines: Discipline[];
};

type ColorBy = "discipline" | "role";

const W = 1000;
const H = 640;
const CX = W / 2;
const CY = H / 2;

/** Roles reuse the same validated slots, in their own fixed order. */
const ROLE_COLOR = Object.fromEntries(
  PARTICIPATION_ROLES.map((r, i) => [r, DISCIPLINE_COLOR[DISCIPLINES[i]].dark]),
) as Record<ParticipationRole, string>;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Each discipline is a cluster on an ellipse; people with several fields sit between them, as bridges. */
const CENTERS = Object.fromEntries(
  DISCIPLINES.map((d, i) => {
    const a = (i / DISCIPLINES.length) * Math.PI * 2 - Math.PI / 2;
    return [d, { x: CX + Math.cos(a) * 360, y: CY + Math.sin(a) * 200, a }];
  }),
) as Record<Discipline, { x: number; y: number; a: number }>;

function place(p: StarPerson) {
  const h = hash(p.id);
  const angle = ((h % 3600) / 3600) * Math.PI * 2;
  if (p.disciplines.length === 0) {
    const r = 20 + ((h >> 12) % 60);
    return { x: CX + Math.cos(angle) * r * 1.4, y: CY + Math.sin(angle) * r };
  }
  const x = p.disciplines.reduce((s, d) => s + CENTERS[d].x, 0) / p.disciplines.length;
  const y = p.disciplines.reduce((s, d) => s + CENTERS[d].y, 0) / p.disciplines.length;
  const r = (p.disciplines.length === 1 ? 26 : 14) + ((h >> 12) % 46);
  return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r * 0.8 };
}


/** A pen-drawn line: a slightly wandering curve, seeded so it is the same on server and client. */
function pen(x1: number, y1: number, x2: number, y2: number, seed: string, pass = 0) {
  const h = hash(seed + pass);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const j = (k: number) => (((h >>> k) % 1000) / 1000 - 0.5) * Math.min(14, len * 0.09);
  const a = j(0), b = j(8), c = j(16), d = j(4);
  const s = (n: number) => n.toFixed(1);
  return `M${s(x1 + nx * d * 0.4)} ${s(y1 + ny * d * 0.4)} C${s(x1 + dx * 0.3 + nx * a)} ${s(y1 + dy * 0.3 + ny * a)} ${s(x1 + dx * 0.7 + nx * b)} ${s(y1 + dy * 0.7 + ny * b)} ${s(x2 + nx * c * 0.4)} ${s(y2 + ny * c * 0.4)}`;
}

/** Faint background stars: decoration only, deterministic so server and client agree. */
const SKY = Array.from({ length: 140 }, (_, i) => {
  const h = hash(`sky-${i}`);
  return { x: (h >>> 0) % W, y: (h >>> 10) % H, r: 0.4 + ((h >>> 20) % 10) / 10, o: 0.15 + ((h >>> 5) % 40) / 100 };
});

/** One dot per person, whatever number of fields: the lines carry the fields, the dot is the person. */
const PERSON_GOLD = "#d49a00";

export function Constellation({ people, meId }: { people: StarPerson[]; meId?: string | null }) {
  const [colorBy, setColorBy] = useState<ColorBy>("discipline");
  const [focus, setFocus] = useState<string | null>(null); // a discipline or role being highlighted
  const [hover, setHover] = useState<string | null>(null);

  const stars = useMemo(() => people.map((p) => ({ p, ...place(p) })), [people]);
  const color = (p: StarPerson) =>
    colorBy === "discipline"
      ? p.disciplines.length ? PERSON_GOLD : UNSPECIFIED.dark
      : p.roles[0] ? ROLE_COLOR[p.roles[0]] : UNSPECIFIED.dark;
  const matches = (p: StarPerson) =>
    !focus || (colorBy === "discipline" ? p.disciplines.includes(focus as Discipline) : p.roles.includes(focus as ParticipationRole));
  const hovered = stars.find((s) => s.p.id === hover);

  const legend =
    colorBy === "discipline"
      ? DISCIPLINES.map((d) => ({ key: d as string, label: d as string, color: DISCIPLINE_COLOR[d].dark, n: people.filter((p) => p.disciplines.includes(d)).length }))
      : PARTICIPATION_ROLES.map((r) => ({ key: r as string, label: ROLE_INFO[r].label, color: ROLE_COLOR[r], n: people.filter((p) => p.roles.includes(r)).length }));

  return (
    <figure className="sky overflow-hidden rounded-[var(--radius)]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <figcaption className="text-sm text-sky-fg-dim">
          {people.length} {people.length === 1 ? "person" : "people"} · each star is someone in the community, placed near their field
        </figcaption>
        <div role="group" aria-label="Colour stars by" className="inline-flex rounded-full p-0.5 ring-1 ring-inset ring-sky-line">
          {(["discipline", "role"] as const).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={colorBy === c}
              onClick={() => {
                setColorBy(c);
                setFocus(null);
              }}
              className={`rounded-full px-3 py-1 text-xs transition ${colorBy === c ? "bg-sky-fg text-sky-bg" : "text-sky-fg-dim hover:text-sky-fg"}`}
            >
              {c === "discipline" ? "By field" : "By role"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="group" aria-label="Community map">
          {SKY.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="var(--sky-fg)" opacity={s.o} aria-hidden />
          ))}

          {/* Cluster anchors and their names. Position + label carry identity; colour reinforces it. */}
          {DISCIPLINES.map((d) => {
            const c = CENTERS[d];
            const above = Math.sin(c.a) < 0;
            const dim = colorBy === "discipline" && focus && focus !== d;
            return (
              <g key={d} opacity={dim ? 0.25 : 1} aria-hidden>
                <circle cx={c.x} cy={c.y} r={58} fill={DISCIPLINE_COLOR[d].dark} opacity={0.08} />
                <circle cx={c.x} cy={c.y} r={3} fill={DISCIPLINE_COLOR[d].dark} />
                <text
                  x={c.x}
                  y={above ? c.y - 66 : c.y + 78}
                  textAnchor="middle"
                  className="hidden fill-[var(--sky-fg-dim)] text-[15px] sm:block"
                >
                  {d}
                </text>
              </g>
            );
          })}

          {/* Threads from each person to every field they belong to: bridges become visible. */}
          {stars.map(({ p, x, y }) =>
            p.disciplines.map((d) => {
              const o = matches(p) ? (hover === p.id ? 0.95 : 0.5) : 0.07;
              const w = hover === p.id ? 2 : 1.3;
              return (
                <g key={`${p.id}-${d}`} fill="none" stroke={DISCIPLINE_COLOR[d].dark} strokeLinecap="round" opacity={o} aria-hidden>
                  <path d={pen(x, y, CENTERS[d].x, CENTERS[d].y, `${p.id}-${d}`, 0)} strokeWidth={w} />
                  <path d={pen(x, y, CENTERS[d].x, CENTERS[d].y, `${p.id}-${d}`, 1)} strokeWidth={w * 0.6} opacity={0.7} />
                </g>
              );
            }),
          )}

          {stars.map(({ p, x, y }) => {
            const on = matches(p);
            const r = 5 + Math.min(p.roles.length, 4);
            const isMe = p.id === meId;
            return (
              <Link
                key={p.id}
                href={`/people/${p.handle}`}
                aria-label={`${p.name}${p.organisation ? `, ${p.organisation}` : ""}. ${p.roles.map((r) => ROLE_INFO[r].label).join(", ")}${p.disciplines.length ? `. Field: ${p.disciplines.join(", ")}` : ""}`}
                onMouseEnter={() => setHover(p.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(p.id)}
                onBlur={() => setHover(null)}
                className="outline-none"
              >
                <circle cx={x} cy={y} r={r + 10} fill="transparent" />
                <circle cx={x} cy={y} r={r * 2.2} fill={color(p)} opacity={on ? 0.18 : 0.04} />
                <circle cx={x} cy={y} r={r} fill={color(p)} stroke="var(--sky-bg)" strokeWidth={2} opacity={on ? 1 : 0.2} />
                {isMe ? <circle cx={x} cy={y} r={r + 5} fill="none" stroke="var(--sky-fg)" strokeWidth={1.5} strokeDasharray="3 3" /> : null}
                {hover === p.id ? <circle cx={x} cy={y} r={r + 4} fill="none" stroke="var(--sky-fg)" strokeWidth={2} /> : null}
              </Link>
            );
          })}
        </svg>

        {hovered ? (
          <div
            className="pointer-events-none absolute z-10 w-56 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-[var(--radius-sm)] bg-sky-bg/95 p-3 text-sm text-sky-fg shadow-lg ring-1 ring-sky-line"
            style={{ left: `${(hovered.x / W) * 100}%`, top: `${(hovered.y / H) * 100}%` }}
          >
            <p className="font-medium">{hovered.p.name}{hovered.p.id === meId ? " (you)" : ""}</p>
            {hovered.p.organisation ? <p className="text-xs text-sky-fg-dim">{hovered.p.organisation}</p> : null}
            <p className="mt-1 text-xs text-sky-fg-dim">{hovered.p.roles.map((r) => ROLE_INFO[r].label).join(" · ")}</p>
            {hovered.p.disciplines.length ? (
              <ul className="mt-1.5 grid gap-0.5 text-xs">
                {hovered.p.disciplines.map((d) => (
                  <li key={d} className="flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: DISCIPLINE_COLOR[d].dark }} />
                    {d}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 px-4 pb-4 sm:px-6 sm:pb-5" role="group" aria-label="Highlight">
        {legend.map((l) => (
          <button
            key={l.key}
            type="button"
            aria-pressed={focus === l.key}
            onClick={() => setFocus(focus === l.key ? null : l.key)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs ring-1 ring-inset transition ${focus === l.key ? "bg-sky-fg/15 text-sky-fg ring-sky-fg/50" : "text-sky-fg-dim ring-sky-line hover:text-sky-fg"}`}
          >
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: l.color }} />
            {l.label}
            <span className="font-mono tabular-nums opacity-70">{l.n}</span>
          </button>
        ))}
        <span className="inline-flex items-center gap-2 px-2 py-1 text-xs text-sky-fg-dim">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: UNSPECIFIED.dark }} />
          no field yet
        </span>
      </div>
    </figure>
  );
}
