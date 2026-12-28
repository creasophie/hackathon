"use client";

import { useEffect } from "react";

/**
 * Join page, desktop: puts the hero dove's beak on the "I" of "INFORMATION" in the privacy box,
 * and its top between the top two bars of the last E of the title. Measured, so it holds at any width.
 */
export function AlignDove() {
  useEffect(() => {
    const place = () => {
      const h1 = document.querySelector("h1");
      const header = h1?.closest("header");
      const dove = header?.querySelector<HTMLElement>(".sk.abs");
      const h2 = [...document.querySelectorAll("h2")].find((x) => x.textContent?.toLowerCase().startsWith("what we do"));
      if (!header || !dove || !h1 || !h2) return;
      if (window.innerWidth < 1024) {
        for (const p of ["left", "top", "right"]) dove.style.removeProperty(p);
        return;
      }
      const t = h2.firstChild;
      if (!t || t.nodeType !== Node.TEXT_NODE) return;
      const i = (t.textContent ?? "").toLowerCase().indexOf("information");
      if (i < 0) return;
      const r = document.createRange();
      r.setStart(t, i);
      r.setEnd(t, i + 1);
      const I = r.getBoundingClientRect();
      const hb = header.getBoundingClientRect();
      const h1b = h1.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(h1).fontSize);
      const w = dove.offsetWidth;
      // the drawing sits slightly inside its box (measured: measured, then trimmed by eye)
      const left = I.left - hb.left - 0.0237 * w;
      const top = h1b.top - hb.top + 0.324 * fs - 0.0217 * w;
      dove.style.setProperty("left", `${left}px`, "important");
      dove.style.setProperty("top", `${top}px`, "important");
      dove.style.setProperty("right", "auto", "important");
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
