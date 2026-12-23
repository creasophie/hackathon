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

/** Ticker title: drifts slowly, a little faster while the pointer is on it. */
export function Ticker({ phrase }: { phrase: string }) {
  const root = useRef<HTMLHeadingElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = root.current, tr = track.current;
    if (!el || !tr) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, speed = 0, target = 0, raf = 0, last = performance.now();
    const FAST = 1 / 38, SLOW = 1 / 260; // fractions of one loop per second
    target = speed = SLOW;
    const over = () => { target = FAST; };
    const out = () => { target = SLOW; };
    el.addEventListener("pointerenter", over);
    el.addEventListener("pointerleave", out);
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      speed += (target - speed) * Math.min(1, dt * 2.5);
      const half = tr.scrollWidth / 2;
      x = (x + speed * dt * half) % half;
      tr.style.transform = `translateX(${-x}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointerenter", over); el.removeEventListener("pointerleave", out); };
  }, []);
  return (
    <h2 ref={root} className="ticker big" aria-label={phrase}>
      <span ref={track} className="track" aria-hidden="true">
        {[0, 1].map((k) => (
          <span key={k} className="grp">
            {[0, 1, 2].map((n) => (<span key={n}>{phrase}<i>&bull;</i></span>))}
          </span>
        ))}
      </span>
    </h2>
  );
}

/** Slowly drifting row of links, standing still while the pointer is on it. */
export function Drift({ children, loop = 42 }: { children: ReactNode; loop?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current, tr = track.current;
    if (!el || !tr) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, speed = 1 / loop, target = speed, raf = 0, last = performance.now();
    const stop = () => { target = 0; };
    const go = () => { target = 1 / loop; };
    el.addEventListener("pointerenter", stop);
    el.addEventListener("pointerleave", go);
    el.addEventListener("focusin", stop);
    el.addEventListener("focusout", go);
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      speed += (target - speed) * Math.min(1, dt * 4);
      const half = tr.scrollWidth / 2;
      x = (x + speed * dt * half) % half;
      tr.style.transform = `translateX(${-x}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointerenter", stop); el.removeEventListener("pointerleave", go); el.removeEventListener("focusin", stop); el.removeEventListener("focusout", go); };
  }, [loop]);
  return (
    <div ref={root} className="ways">
      <div ref={track} className="wtrack">{children}</div>
    </div>
  );
}
