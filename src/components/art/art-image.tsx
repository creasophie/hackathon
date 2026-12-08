import Image from "next/image";
import type { Artwork } from "@/content/artworks";
import { cn } from "@/lib/utils";

const FALLBACK = ["#0f7a4f", "#6250d6", "#2a78d6", "#f2f1eb"];

/** Generative stand-in used when no artwork is available, so layouts never break. */
export function ArtFallback({ seed = "wpgp", palette = FALLBACK, className }: { seed?: string; palette?: string[]; className?: string }) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const [a, b, c] = [palette[0], palette[1] ?? palette[0], palette[2] ?? palette[0]];
  return (
    <div
      aria-hidden
      className={cn("absolute inset-0 overflow-hidden bg-ink-2", className)}
      style={{
        background: `radial-gradient(60% 70% at ${20 + (h % 60)}% ${10 + (h % 50)}%, ${a}aa, transparent 65%), radial-gradient(50% 60% at ${80 - (h % 40)}% 80%, ${b}99, transparent 60%), conic-gradient(from ${h % 360}deg at 50% 50%, ${c}44, transparent 30%, ${a}33, transparent 70%), #f2f1eb`,
      }}
    />
  );
}

export function thumbSrc(src: string) {
  return src.replace(/-1600\.webp$/, "-800.webp");
}

/** Fills its (relative) parent with an artwork, or a generative fallback. */
export function ArtImage({
  art,
  seed,
  sizes = "100vw",
  priority,
  className,
  thumb,
}: {
  art?: Artwork;
  seed?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  thumb?: boolean;
}) {
  if (!art) return <ArtFallback seed={seed} className={className} />;
  return (
    <Image
      src={thumb ? thumbSrc(art.src) : art.src}
      alt={`${art.title} by ${art.artist}`}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
    />
  );
}

export function ArtCredit({ art, className }: { art?: Artwork; className?: string }) {
  if (!art) return null;
  return (
    <p className={cn("font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ivory-mute", className)}>
      {art.artist} — {art.title}
    </p>
  );
}
