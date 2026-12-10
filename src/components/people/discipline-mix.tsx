import { DISCIPLINE_COLOR, DISCIPLINES, type Discipline } from "@/lib/taxonomy";

/**
 * The fields present in a group, as coloured dots with the field name alongside
 * (or as an accessible label in compact mode). Optionally hints when nobody brings AI.
 */
export function DisciplineMix({
  mix,
  compact = false,
  aiHint = false,
}: {
  mix: Map<Discipline, number> | undefined;
  compact?: boolean;
  aiHint?: boolean;
}) {
  const present = DISCIPLINES.filter((d) => mix?.get(d));
  const noAi = aiHint && !mix?.get("Technology & AI");
  if (!present.length && !noAi) return null;
  return (
    <div className="grid gap-1.5">
      {present.length ? (
        <ul className={compact ? "flex flex-wrap gap-1" : "flex flex-wrap gap-x-3 gap-y-1 text-xs text-ivory-dim"} aria-label="Fields in this group">
          {present.map((d) => (
            <li key={d} className="flex items-center gap-1.5" title={`${d} · ${mix!.get(d)}`}>
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: DISCIPLINE_COLOR[d].light }} />
              {compact ? <span className="sr-only">{d}</span> : `${d} · ${mix!.get(d)}`}
            </li>
          ))}
        </ul>
      ) : null}
      {noAi ? <p className="text-xs text-ivory-mute">No one with Technology &amp; AI yet: on the day each group needs someone who can work with AI.</p> : null}
    </div>
  );
}
