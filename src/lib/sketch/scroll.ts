/* eslint-disable */
// @ts-nocheck
/* Sketches draw with the scroll: progress follows position, never un-draws.
   One shared loop for every sketch on the page (ported from the typographic site). */
import { clamp, eo } from "./ink";

const sks = new Set();
let raf = 0;
let listening = false;
let timer;
const reduce = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function need() {
  if (!raf) raf = requestAnimationFrame(tick);
}

function tick() {
  raf = 0;
  const vh = innerHeight,
    dh = document.documentElement.scrollHeight,
    end = scrollY + vh >= dh - 6;
  let busy = false;
  for (const s of sks) {
    if (!s.host.offsetParent) continue;
    const r = s.host.getBoundingClientRect();
    if (r.bottom < 0 && !(s.tg > 0)) continue;
    let tg = reduce() ? 1 : clamp((vh * 0.96 - r.top) / (Math.min(vh * 0.42, 260) + r.height * 0.6));
    if (end && r.top < vh) tg = 1;
    if (r.bottom < vh * 0.9) tg = Math.max(tg, 0.999);
    s.tg = Math.max(s.tg || 0, tg);
    s.cu = s.cu || 0;
    if (Math.abs(s.tg - s.cu) > 0.002) {
      s.cu += (s.tg - s.cu) * 0.14 + Math.sign(s.tg - s.cu) * 0.002;
      if (s.cu > s.tg) s.cu = s.tg;
      s.set(eo(clamp(s.cu)));
      busy = true;
    } else if (s.cu !== s.tg) {
      s.cu = s.tg;
      s.set(eo(clamp(s.cu)));
    }
  }
  if (busy) need();
}

/** Start drawing a sketch as it scrolls into view. Returns a function that stops it. */
export function trackSketch(s) {
  sks.add(s);
  if (!listening) {
    listening = true;
    addEventListener("scroll", need, { passive: true });
    addEventListener("resize", need);
    timer = setInterval(need, 700);
  }
  need();
  return () => {
    sks.delete(s);
    if (!sks.size && listening) {
      listening = false;
      removeEventListener("scroll", need);
      removeEventListener("resize", need);
      clearInterval(timer);
    }
  };
}
