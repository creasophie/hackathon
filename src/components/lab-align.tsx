"use client";

import { useEffect } from "react";

/** Lab page, desktop: the atom's lowest point sits on the bottom of "DIRECTION" and its right end on the right edge of the step boxes below. */
export function LabAlign() {
  useEffect(() => {
    const place = () => {
      const h1 = document.querySelector("h1");
      const header = h1?.closest("header");
      const fig = header?.querySelector<HTMLElement>(".sk.abs");
      const ol = document.querySelector("ol");
      if (!h1 || !header || !fig || !ol) return;
      if (window.innerWidth < 640) return;
      const hb = header.getBoundingClientRect();
      const w = fig.offsetWidth;
      const rg = document.createRange();
      rg.selectNodeContents(h1);
      const rects = [...rg.getClientRects()].filter((r) => r.width > 1);
      const last = rects[rects.length - 1];
      const fs = parseFloat(getComputedStyle(h1).fontSize);
      const glyphBottom = last.bottom - 0.204 * fs;
      // the drawing sits inside its box: 9.7% from the right, 12.1% from the bottom (measured)
      const left = ol.getBoundingClientRect().right - hb.left + 0.0966 * w - w;
      const top = glyphBottom - hb.top + 0.1207 * w - w;
      // on narrower screens the title would run into the drawing: then leave the page's own placement
      const titleRight = Math.max(...rects.map((r) => r.right));
      if (left + hb.left + 0.05 * w < titleRight + 12) {
        for (const k of ["left", "top", "right"]) fig.style.removeProperty(k);
        return;
      }
      fig.style.setProperty("left", `${left}px`, "important");
      fig.style.setProperty("top", `${top}px`, "important");
      fig.style.setProperty("right", "auto", "important");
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
