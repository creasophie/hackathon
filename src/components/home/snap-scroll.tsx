"use client";

import { useEffect } from "react";

/**
 * The hero is scrubbed by scrolling. Once you reach its end the page "falls in" as one full screen,
 * and the next scroll down falls into the following section, instead of a slow drift.
 */
export function SnapScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const hero = document.querySelector<HTMLElement>(".wph");
    if (!hero) return;
    let last = scrollY;
    let dir = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let busy = false;
    const go = (y: number) => {
      busy = true;
      scrollTo({ top: y, behavior: "smooth" });
      setTimeout(() => { busy = false; last = scrollY; }, 700);
    };
    const settle = () => {
      if (busy) return;
      const vh = innerHeight;
      const inv = document.getElementById("invitation");
      const next = document.getElementById("support");
      const page = hero.offsetTop + hero.offsetHeight; // top of the invitation
      const span = page - vh; // hero fully scrubbed, still one full screen
      const points = [span, page];
      if (inv) {
        if (inv.offsetHeight > vh + 2) points.push(page + inv.offsetHeight - vh); // bottom of the invitation
        if (next) points.push(next.getBoundingClientRect().top + scrollY);
      }
      points.sort((a, b) => a - b);
      const y = scrollY;
      if (y >= span - vh * 0.35 && y < span) {
        if (dir > 0) go(span);
        return;
      }
      for (let i = 0; i < points.length - 1; i++) {
        if (y > points[i] + 2 && y < points[i + 1] - 2 && points[i + 1] - points[i] <= vh * 1.2) {
          go(dir >= 0 ? points[i + 1] : points[i]);
          return;
        }
      }
    };
    const onScroll = () => {
      if (busy) return;
      const d = scrollY - last;
      if (Math.abs(d) > 0) dir = d > 0 ? 1 : -1;
      last = scrollY;
      clearTimeout(timer);
      timer = setTimeout(settle, 140);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); clearTimeout(timer); };
  }, []);
  return null;
}
