"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  da: number;
  tone: 0 | 1 | 2;
};

const COLORS = [
  "15, 92, 76",
  "196, 92, 38",
  "59, 107, 154",
] as const;

function seedParticles(count: number, w: number, h: number): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.22,
      a: 0.18 + Math.random() * 0.35,
      da: 0.0015 + Math.random() * 0.0025,
      tone: (i % 3) as 0 | 1 | 2,
    });
  }
  return out;
}

/** Lightweight floating dots: no neighbor links, pauses off-tab. */
export function AuthParticles({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let particles: Particle[] = [];
    let raf = 0;
    let running = true;
    let visible = !document.hidden;
    let last = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(36, Math.max(18, Math.floor((w * h) / 28000)));
      particles = seedParticles(count, w, h);
    }

    function tick(now: number) {
      if (!running) return;
      raf = window.requestAnimationFrame(tick);

      if (!visible) return;
      // ~30fps cap: enough motion, less main-thread load while scrolling
      if (now - last < 32) return;
      last = now;

      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      ctx!.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.da;
        if (p.a > 0.5 || p.a < 0.12) p.da *= -1;

        if (p.y < -10) {
          p.y = h + 8;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 8;
        if (p.x > w + 10) p.x = -8;

        ctx!.beginPath();
        ctx!.fillStyle = `rgba(${COLORS[p.tone]}, ${p.a})`;
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function onVisibility() {
      visible = !document.hidden;
      if (visible) last = 0;
    }

    resize();
    raf = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}
