"use client";

import { useEffect, useRef } from "react";

export type TechKind = "ai" | "chain" | "bio" | "robotics";

const COLORS: Record<TechKind, string> = {
  ai: "157,140,255",
  chain: "255,91,31",
  bio: "212,242,90",
  robotics: "94,224,230",
};

/**
 * Small generative studies, one per exponential technology. Pointer position
 * steers each piece; reduced-motion renders a single still frame.
 *  ai       – a layered neural lattice whose activations ripple toward the cursor
 *  chain    – blocks being appended and linked, each hash a different rhythm
 *  bio      – a double helix whose twist follows the pointer
 *  robotics – a jointed arm reaching for the pointer (inverse kinematics)
 */
export function TechStudy({ kind, label }: { kind: TechKind; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = COLORS[kind];
    let w = 0;
    let h = 0;
    const ptr = { x: 0.65, y: 0.4 };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    let raf = 0;
    let t = 0;
    const chain: { x: number; born: number; seed: number }[] = [];

    const draw = () => {
      t += 1 / 60;
      ctx.clearRect(0, 0, w, h);
      const px = ptr.x * w;
      const py = ptr.y * h;

      if (kind === "ai") {
        const layers = [4, 7, 7, 3];
        const nodes = layers.map((n, li) =>
          Array.from({ length: n }, (_, i) => ({ x: ((li + 0.6) / (layers.length + 0.2)) * w, y: ((i + 1) / (n + 1)) * h })),
        );
        for (let li = 0; li < nodes.length - 1; li++) {
          for (const a of nodes[li]) {
            for (const b of nodes[li + 1]) {
              const d = Math.hypot((a.x + b.x) / 2 - px, (a.y + b.y) / 2 - py);
              const act = 0.5 + 0.5 * Math.sin(t * 2.2 - d / 40 + li);
              ctx.strokeStyle = `rgba(${c},${0.05 + act * 0.35 * Math.max(0.2, 1 - d / (w * 0.7))})`;
              ctx.lineWidth = 0.6 + act;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        for (const layer of nodes)
          for (const n of layer) {
            const act = 0.5 + 0.5 * Math.sin(t * 2.2 - Math.hypot(n.x - px, n.y - py) / 40);
            ctx.fillStyle = `rgba(${c},${0.35 + act * 0.65})`;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 3 + act * 3, 0, Math.PI * 2);
            ctx.fill();
          }
      }

      if (kind === "chain") {
        const bw = 46;
        const gap = 18;
        if (chain.length === 0 || t - chain[chain.length - 1].born > 1.1) {
          chain.push({ x: (chain.length ? chain[chain.length - 1].x : -bw) + bw + gap, born: t, seed: Math.random() });
        }
        const head = chain[chain.length - 1].x + bw;
        const shift = Math.max(0, head - w * (0.55 + ptr.x * 0.4));
        const cy = h / 2 + (ptr.y - 0.5) * 30;
        chain.forEach((b, i) => {
          const x = b.x - shift;
          if (x < -bw * 2) return;
          const age = Math.min(1, (t - b.born) / 0.6);
          ctx.strokeStyle = `rgba(${c},${0.3 + 0.7 * age})`;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x, cy - bw / 2, bw * age, bw);
          for (let k = 0; k < 5; k++) {
            ctx.fillStyle = `rgba(243,237,226,${0.15 + ((b.seed * (k + 3) * 97) % 1) * 0.6})`;
            ctx.fillRect(x + 6, cy - bw / 2 + 7 + k * 7, (bw - 12) * (((b.seed * (k + 1) * 31) % 1) * 0.8 + 0.2) * age, 2);
          }
          if (i > 0) {
            ctx.strokeStyle = `rgba(${c},0.6)`;
            ctx.beginPath();
            ctx.moveTo(x - gap, cy);
            ctx.lineTo(x, cy);
            ctx.stroke();
          }
        });
        while (chain.length > 40) chain.shift();
      }

      if (kind === "bio") {
        const twist = 0.035 + ptr.x * 0.05;
        const amp = h * (0.18 + ptr.y * 0.14);
        for (let x = 10; x < w - 10; x += 9) {
          const ph = x * twist + t * 1.4;
          const y1 = h / 2 + Math.sin(ph) * amp;
          const y2 = h / 2 + Math.sin(ph + Math.PI) * amp;
          const depth = (Math.cos(ph) + 1) / 2;
          ctx.strokeStyle = `rgba(243,237,226,${0.08 + depth * 0.18})`;
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
          ctx.fillStyle = `rgba(${c},${0.3 + depth * 0.7})`;
          ctx.beginPath();
          ctx.arc(x, y1, 1.5 + depth * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${c},${0.3 + (1 - depth) * 0.7})`;
          ctx.beginPath();
          ctx.arc(x, y2, 1.5 + (1 - depth) * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (kind === "robotics") {
        // two-segment inverse kinematics from a base at the bottom
        const bx = w * 0.3;
        const by = h - 14;
        const L1 = Math.min(w, h) * 0.42;
        const L2 = Math.min(w, h) * 0.36;
        const tx = px + Math.sin(t) * 8;
        const ty = Math.min(py, by - 10) + Math.cos(t * 1.3) * 8;
        const d = Math.min(Math.hypot(tx - bx, ty - by), L1 + L2 - 1);
        const base = Math.atan2(ty - by, tx - bx);
        const a1 = base - Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
        const ex = bx + Math.cos(a1) * L1;
        const ey = by + Math.sin(a1) * L1;
        const a2 = Math.atan2(ty - ey, tx - ex);
        const hx = ex + Math.cos(a2) * L2;
        const hy = ey + Math.sin(a2) * L2;
        ctx.strokeStyle = "rgba(243,237,226,0.12)";
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(bx, by, L1 + L2, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(${c},0.9)`;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.lineTo(hx, hy);
        ctx.stroke();
        ctx.lineWidth = 1;
        for (const [x, y, r] of [[bx, by, 7], [ex, ey, 5], [hx, hy, 4]] as const) {
          ctx.fillStyle = "#0B0A09";
          ctx.strokeStyle = `rgba(${c},1)`;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.strokeStyle = "rgba(255,91,31,0.8)";
        ctx.beginPath();
        ctx.arc(tx, ty, 9 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    draw();

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      ptr.y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    };
    canvas.addEventListener("pointermove", move);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", move);
      window.removeEventListener("resize", resize);
    };
  }, [kind]);

  return <canvas ref={ref} role="img" aria-label={label} className="h-56 w-full touch-none" />;
}
