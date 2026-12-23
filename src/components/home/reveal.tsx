"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
