"use client";

import { useEffect, useRef } from "react";

type Counts = { users: number; groups: number; proposals: number; ideas: number; tasks: number; tasksDone: number };

/**
 * Generative "collective intelligence" field. Every node is a real record
 * (person, group, proposal, idea, task); links form between nearby nodes the
 * way collaborations do. The cursor acts as an attractor. Seeds a faint
 * ambient field so the piece is alive even before the community arrives.
 */
export function CollectiveNetwork({ counts }: { counts: Counts }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const kinds: [number, string, number][] = [
      [counts.users, "243,237,226", 2.6],
      [counts.groups, "157,140,255", 4],
      [counts.proposals, "255,91,31", 3.4],
      [counts.ideas, "94,224,230", 2.4],
      [counts.tasksDone, "212,242,90", 2.2],
      [Math.max(0, counts.tasks - counts.tasksDone), "212,242,90", 1.4],
    ];
    type N = { x: number; y: number; vx: number; vy: number; r: number; c: string; a: number };
    const nodes: N[] = [];
    let w = 0;
    let h = 0;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const add = (c: string, r: number, a: number) =>
      nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3, r, c, a });
    for (const [n, c, r] of kinds) for (let i = 0; i < Math.min(n, 120); i++) add(c, r, 0.95);
    // ambient field: potential not yet realised
    for (let i = 0; i < 70; i++) add("243,237,226", 1, 0.25);

    let raf = 0;
    const LINK = 120;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of nodes) {
        const dx = mouse.x - p.x;
        const dy = mouse.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 220 * 220) {
          p.vx += dx * 0.00004;
          p.vy += dy * 0.00004;
        }
        p.vx *= 0.995;
        p.vy *= 0.995;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(${a.c},${(1 - d / LINK) * 0.22 * Math.min(a.a, b.a) * 2})`;
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const p of nodes) {
        ctx.fillStyle = `rgba(${p.c},${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.r > 2) {
          ctx.fillStyle = `rgba(${p.c},0.08)`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    frame();

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
    };
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [counts]);

  return (
    <figure className="relative">
      <canvas
        ref={ref}
        className="h-[340px] w-full rounded-[var(--radius)] bg-ink/60 ring-1 ring-inset ring-line sm:h-[420px]"
        aria-label="Generative network: each point is a real person, group, proposal, idea or task on this platform"
        role="img"
      />
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-ivory-mute">
        <span><i className="mr-1.5 inline-block size-2 rounded-full bg-ivory" />people</span>
        <span><i className="mr-1.5 inline-block size-2 rounded-full bg-violet" />groups</span>
        <span><i className="mr-1.5 inline-block size-2 rounded-full bg-signal" />proposals</span>
        <span><i className="mr-1.5 inline-block size-2 rounded-full bg-cyan" />ideas</span>
        <span><i className="mr-1.5 inline-block size-2 rounded-full bg-lime" />tasks</span>
        <span className="opacity-70">faint: potential not yet joined</span>
      </figcaption>
    </figure>
  );
}
