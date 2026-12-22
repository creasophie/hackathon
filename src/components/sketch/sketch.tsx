"use client";

import { useEffect, useRef } from "react";
import DATA from "@/lib/sketch/data.json";
import { mkSk, clamp } from "@/lib/sketch/ink";
import { trackSketch } from "@/lib/sketch/scroll";

export type SketchName = "bird" | "globe" | "fig1" | "fig2" | "fig3" | "t_dove" | "t_globe" | "t_pup1" | "t_pup2" | "pups" | "mybull" | "duoA" | "duoB" | "duo";

/**
 * A hand-drawn pen sketch that is drawn while it scrolls into view.
 * `width` is the width in px on a wide screen; it scales down to 60% on small screens.
 * Decorative only, so it is hidden from assistive technology.
 */
export function Sketch({ name, width, className, style }: { name: SketchName; width: number; className?: string; style?: React.CSSProperties }) {
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = host.current;
    const def = (DATA as Record<string, unknown>)[name];
    if (!el || !def) return;
    const w = width * clamp(innerWidth / 1100, 0.6, 1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s: any = mkSk(def, el, w, true, name.startsWith("fig") ? 2.6 : null);
    s.el.style.position = "relative";
    el.style.width = w + "px";
    el.style.height = s.h + "px";
    s.host = el;
    s.set(0);
    const stop = trackSketch(s);
    return () => {
      stop();
      el.innerHTML = "";
    };
  }, [name, width]);
  return <span ref={host} className={`sk ${className ?? ""}`} style={style} aria-hidden="true" />;
}
