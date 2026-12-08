import { cn } from "@/lib/utils";

/** Deterministic generative avatar from a seed: no photos, no stock. */
function hash(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PALETTE = ["#0f7a4f", "#2a78d6", "#6250d6", "#1baf7a", "#e87ba4", "#eda100"];

export function Avatar({
  seed,
  name,
  size = 36,
  className,
}: {
  seed: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const h = hash(seed || name || "x");
  const a = PALETTE[h % PALETTE.length];
  const b = PALETTE[(h >> 3) % PALETTE.length] === a ? PALETTE[(h >> 5) % PALETTE.length] : PALETTE[(h >> 3) % PALETTE.length];
  const angle = h % 360;
  const cx = 20 + ((h >> 7) % 60);
  const cy = 20 + ((h >> 11) % 60);
  const r = 18 + ((h >> 13) % 22);
  const initials = (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-line-strong", className)}
      style={{ width: size, height: size }}
      title={name}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <linearGradient id={`g${h}`} gradientTransform={`rotate(${angle} .5 .5)`}>
            <stop offset="0" stopColor={a} />
            <stop offset="1" stopColor="#f2f1eb" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#g${h})`} />
        <circle cx={cx} cy={cy} r={r} fill={b} opacity="0.85" style={{ mixBlendMode: "screen" }} />
        <circle cx={100 - cx} cy={100 - cy} r={r / 2} fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="2" />
      </svg>
      {initials && size >= 28 ? (
        <span className="relative font-mono font-medium text-white [text-shadow:0_1px_2px_rgba(0,0,0,.35)]" style={{ fontSize: size * 0.34 }}>
          {initials}
        </span>
      ) : null}
    </span>
  );
}
