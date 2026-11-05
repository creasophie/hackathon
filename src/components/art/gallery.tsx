"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Artwork } from "@/content/artworks";

const thumb = (s: string) => s.replace(/-1600\.webp$/, "-800.webp");

/** Editorial masonry gallery with a keyboard-friendly lightbox. */
export function Gallery({ items, showArtist = true }: { items: Artwork[]; showArtist?: boolean }) {
  const [idx, setIdx] = useState<number | null>(null);
  const close = useCallback(() => setIdx(null), []);
  const step = useCallback((d: number) => setIdx((i) => (i == null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (idx == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [idx, close, step]);

  const cur = idx != null ? items[idx] : null;

  return (
    <>
      <div className="masonry">
        {items.map((a, i) => (
          <figure key={a.slug} className="group">
            <button
              type="button"
              onClick={() => setIdx(i)}
              className="relative block w-full overflow-hidden rounded-[var(--radius)] bg-ink-2 ring-1 ring-inset ring-line"
              style={{ aspectRatio: `${a.width} / ${a.height}`, boxShadow: `0 30px 80px -40px ${a.palette[0] ?? "#000"}` }}
              aria-label={`Open ${a.title} by ${a.artist}`}
            >
              <Image
                src={thumb(a.src)}
                alt={`${a.title} by ${a.artist}`}
                fill
                sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                className="object-cover transition duration-700 ease-[var(--ease)] group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/70 to-transparent opacity-0 transition group-hover:opacity-100" />
            </button>
            <figcaption className="mt-2 flex items-center justify-between gap-3 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-ivory-mute">
              <span className="truncate">
                {showArtist ? `${a.artist} — ` : ""}
                {a.title}
              </span>
              <span className="flex shrink-0 gap-1" aria-hidden>
                {a.palette.slice(0, 4).map((c) => (
                  <span key={c} className="size-2 rounded-full" style={{ background: c }} />
                ))}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>

      {cur ? (
        <div role="dialog" aria-modal="true" aria-label={`${cur.title} by ${cur.artist}`} className="fixed inset-0 z-[70] grid grid-rows-[1fr_auto] bg-ink/95 backdrop-blur-xl" onClick={close}>
          <div className="relative m-4 sm:m-10" onClick={(e) => e.stopPropagation()}>
            <Image src={cur.src} alt={`${cur.title} by ${cur.artist}`} fill sizes="100vw" className="object-contain" priority />
          </div>
          <div className="wrap flex flex-wrap items-center justify-between gap-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="display text-2xl sm:text-3xl">{cur.title}</p>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ivory-mute">
                <Link href={`/art/${cur.artistSlug}`} className="text-ivory hover:text-signal">{cur.artist}</Link>
                {cur.series ? ` · ${cur.series}` : ""} · {idx! + 1}/{items.length}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => step(-1)} className="h-10 rounded-full px-4 ring-1 ring-inset ring-line-strong hover:bg-ivory/10" aria-label="Previous">←</button>
              <button type="button" onClick={() => step(1)} className="h-10 rounded-full px-4 ring-1 ring-inset ring-line-strong hover:bg-ivory/10" aria-label="Next">→</button>
              <button type="button" onClick={close} className="h-10 rounded-full bg-ivory px-4 text-ink" aria-label="Close">Close</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
