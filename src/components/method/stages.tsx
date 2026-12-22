import type { ReactNode } from "react";
import { METHOD_STAGES, STAGE_INFO, type MethodStage } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

/** Small drawing per stage: wide scatter → connected and deep → converging on one point. */
export function StageGlyph({ stage, className }: { stage: MethodStage; className?: string }) {
  const pts = [
    [12, 14], [30, 8], [52, 18], [70, 10], [88, 20], [20, 34], [44, 30], [64, 38], [82, 32], [36, 46], [58, 50], [76, 48],
  ];
  return (
    <svg viewBox="0 0 100 60" className={cn("h-14 w-24", className)} aria-hidden>
      {stage === "collect"
        ? pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.4} fill="currentColor" opacity={0.35 + (i % 3) * 0.2} />)
        : null}
      {stage === "experiment" ? (
        <>
          {pts.slice(0, 9).map(([x, y], i) => {
            const [x2, y2] = pts[(i + 4) % 9];
            return <line key={`l${i}`} x1={x} y1={y} x2={x2} y2={y2} stroke="currentColor" strokeWidth={0.8} opacity={0.4} />;
          })}
          {pts.slice(0, 9).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill="currentColor" opacity={0.75} />)}
        </>
      ) : null}
      {stage === "realize" ? (
        <>
          {pts.slice(0, 7).map(([x, y], i) => (
            <line key={i} x1={x} y1={y} x2={84} y2={30} stroke="currentColor" strokeWidth={0.8} opacity={0.35} />
          ))}
          {pts.slice(0, 7).map(([x, y], i) => <circle key={`c${i}`} cx={x} cy={y} r={1.8} fill="currentColor" opacity={0.5} />)}
          <circle cx={84} cy={30} r={7} fill="currentColor" />
        </>
      ) : null}
    </svg>
  );
}

/** The three stages side by side. Pass `extra` to add stage-specific content (sessions, counts…). */
export function MethodStages({ extra, compact = false }: { extra?: Partial<Record<MethodStage, ReactNode>>; compact?: boolean }) {
  return (
    <ol className="grid border-2 border-ivory md:grid-cols-3 md:divide-x-2 md:divide-ivory">
      {METHOD_STAGES.map((s) => {
        const info = STAGE_INFO[s];
        return (
          <li key={s} className="flex flex-col p-6 sm:p-7 max-md:border-t-2 max-md:border-ivory first:max-md:border-t-0">
            <div className="flex items-start justify-between gap-4 text-signal">
              <span className="font-mono text-xs">{info.n}</span>
              <StageGlyph stage={s} />
            </div>
            <p className="eyebrow mt-4">{info.verb}</p>
            <h3 className="display mt-1 text-3xl">{info.label}</h3>
            <p className="mt-1 font-medium">{info.shape}</p>
            {!compact ? <p className="mt-3 text-sm leading-relaxed text-ivory-dim">{info.body}</p> : null}
            {extra?.[s] ? <div className="mt-5 grid gap-2 border-t-2 border-ivory pt-4">{extra[s]}</div> : null}
          </li>
        );
      })}
    </ol>
  );
}
