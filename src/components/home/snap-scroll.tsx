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
      const page = hero.offsetTop + hero.offsetHeight; // top of the next section
      const span = page - vh; // hero fully scrubbed, still one full screen
      const y = scrollY;
      if (y >= span - vh * 0.35 && y < span) {
        if (dir > 0) go(span);
      } else if (y > span + 2 && y < page - 2) {
        go(dir >= 0 ? page : span);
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
