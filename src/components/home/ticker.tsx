const ITEMS: [string, "up" | "down"][] = [
  ["PREVENTION", "up"], ["TRUST", "up"], ["FEAR", "down"], ["COLLABORATION", "up"], ["POLARISATION", "down"],
  ["SOCIAL CAPITAL", "up"], ["CONFLICT COST", "down"], ["HUMAN CAPITAL", "up"], ["OPEN SOURCE", "up"],
  ["DISINFORMATION", "down"], ["SHARED VALUE", "up"], ["ISOLATION", "down"], ["PEACE", "up"],
];

/** Market-style ticker tape, after the PEACE IPO concept site. */
export function Ticker({ className = "" }: { className?: string }) {
  const row = ITEMS.map(([label, dir], i) => (
    <span key={i} className="flex items-center gap-2 px-5">
      <span className="text-ivory">{label}</span>
      <span className={dir === "up" ? "text-lime" : "text-signal"}>{dir === "up" ? "▲" : "▼"}</span>
    </span>
  ));
  return (
    <div className={`overflow-hidden border-y border-line bg-ink-1/80 py-3 font-mono text-[0.72rem] tracking-[0.14em] backdrop-blur ${className}`} aria-label="Peace market: prevention, trust and collaboration up; fear and polarisation down">
      <div className="ticker" aria-hidden>
        {row}
        {row}
      </div>
    </div>
  );
}
