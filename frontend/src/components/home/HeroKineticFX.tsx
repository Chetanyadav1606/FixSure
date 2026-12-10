"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  kind: "shard" | "spark";
  life: number;
  maxLife: number;
}

export function HeroKineticFX({
  scene,
  burstKey,
  enabled,
}: {
  scene: "damaged" | "exploded" | "restored";
  burstKey: number;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringRef = useRef<{ radius: number; alpha: number } | null>(null);

  // Trigger dramatic burst whenever scene hits "damaged" or user clicks/taps
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width || 520;
    const h = canvas.height || 520;
    const cx = w * 0.5;
    const cy = h * 0.48;

    if (scene === "damaged" || burstKey > 0) {
      ringRef.current = { radius: 14, alpha: 0.9 };
      const count = scene === "damaged" ? 26 : 18;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 5.2;
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 28,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (scene === "restored" ? 0.6 : 0),
          size: scene === "damaged" && i % 2 === 0 ? 4 + Math.random() * 6 : 2 + Math.random() * 3,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.18,
          alpha: 0.95,
          kind: scene === "damaged" && i % 2 === 0 ? "shard" : "spark",
          life: 0,
          maxLife: 45 + Math.random() * 35,
        });
      }
    } else if (scene === "exploded") {
      // Orbiting golden circuit sparks
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 90;
        particlesRef.current.push({
          x: cx + Math.cos(angle) * dist,
          y: cy + Math.sin(angle) * dist * 1.2,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -0.8 - Math.random() * 1.6,
          size: 2 + Math.random() * 2.5,
          rot: 0,
          vrot: 0,
          alpha: 0.9,
          kind: "spark",
          life: 0,
          maxLife: 55 + Math.random() * 30,
        });
      }
    }
  }, [scene, burstKey, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let raf = 0;
    const loop = () => {
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || 520;
      const h = parent?.clientHeight || 520;
      ctx.clearRect(0, 0, w, h);

      // Shockwave ring
      if (ringRef.current) {
        const r = ringRef.current;
        ctx.save();
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.48, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(197, 155, 67, ${r.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        r.radius += 7.5;
        r.alpha *= 0.9;
        if (r.alpha < 0.03) ringRef.current = null;
      }

      // Shards & golden sparks
      const next: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.rot += p.vrot;
        const progress = p.life / p.maxLife;
        const a = p.alpha * (1 - progress);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.kind === "shard") {
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.5);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(-p.size * 0.3, p.size);
          ctx.closePath();
          ctx.fillStyle = `rgba(226, 232, 240, ${a * 0.7})`;
          ctx.strokeStyle = `rgba(197, 155, 67, ${a * 0.8})`;
          ctx.lineWidth = 0.8;
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 208, 111, ${a})`;
          ctx.fill();
        }
        ctx.restore();
        next.push(p);
      }
      particlesRef.current = next;
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
    />
  );
}
