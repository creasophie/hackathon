"use client";

import { useEffect } from "react";

/** Invite page, desktop: the feet of the two figures end level with the last line of the hero text. */
export function AlignFigures() {
  useEffect(() => {
    const place = () => {
      const h1 = document.querySelector("h1");
      const header = h1?.closest("header");
      const fig = header?.querySelector<HTMLElement>(".sk.abs");
      const lede = h1?.nextElementSibling as HTMLElement | null;
      if (!header || !fig || !lede) return;
      if (window.innerWidth < 640) {
        fig.style.removeProperty("top");
        return;
      }
      const hb = header.getBoundingClientRect();
      const lb = lede.getBoundingClientRect();
      const h = fig.offsetHeight;
      // the drawing ends about 2.7% above the bottom of its box; text baseline sits ~5px above the line box end
      const top = lb.bottom - hb.top - 5 + 0.027 * h - h;
      fig.style.setProperty("top", `${top}px`, "important");
      // never touch the title: keep 16px clear of its right end (the drawing sits ~4.8% inside its box)
      fig.style.removeProperty("left");
      const rg = document.createRange();
      rg.selectNodeContents(h1!);
      const titleRight = rg.getBoundingClientRect().right;
      const fb = fig.getBoundingClientRect();
      const minLeft = titleRight + 16 - 0.048 * fig.offsetWidth;
      if (fb.left < minLeft) {
        fig.style.setProperty("left", `${minLeft - hb.left}px`, "important");
        fig.style.setProperty("right", "auto", "important");
      }
    };
    place();
    window.addEventListener("resize", place);
    document.fonts?.ready.then(place);
    const id = window.setTimeout(place, 600);
    return () => {
      window.removeEventListener("resize", place);
      window.clearTimeout(id);
    };
  }, []);
  return null;
}
