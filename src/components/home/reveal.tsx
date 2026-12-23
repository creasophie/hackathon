"use client";

import { useEffect, useRef, type ReactNode } from "react";
import HW from "@/lib/handwriting.json";

/** Adds the class `in` once the element scrolls into view, which plays the line-by-line reveal. */
export function Reveal({ as: Tag = "div", className = "", children }: { as?: "div" | "h2" | "h3" | "section"; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const T = Tag as any;
  return <T ref={ref} className={`rv ${className}`}>{children}</T>;
}

/** Headline split in lines that slide up one by one. */
export function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className="ln"><span style={{ ["--i" as string]: i }}>{l}</span></span>
      ))}
    </>
  );
}

/** Handwritten line, drawn stroke by stroke from left to right while you scroll. */
export function WriteOn() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paths = Array.from(el.querySelectorAll("path"));
    const set = (p: number) => {
      paths.forEach((path, i) => {
        const s = HW.s[i];
        const t0 = (s.x0 / HW.w) * 0.86;
        const dur = Math.max(((s.x1 - s.x0) / HW.w) * 0.86, s.len / (HW.w * 4)) + 0.02;
        const q = Math.min(1, Math.max(0, (p - t0) / dur));
        path.style.strokeDashoffset = String(1 - q);
      });
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { set(1); return; }
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      set(Math.min(1, Math.max(0, (vh * 0.9 - r.top) / (vh * 0.55))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <svg ref={ref} className="writeon" viewBox={`-6 -6 ${HW.w + 12} ${HW.h + 12}`} role="img" aria-label="The world is accelerating">
      {HW.s.map((s, i) => (
        <path key={i} d={s.d} pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
      ))}
    </svg>
  );
}
