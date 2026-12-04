"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, CheckCircle2 } from "lucide-react";

export function BeforeAfterSlider() {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(92, Math.max(8, pct)));
  };

  return (
    <section className="bg-[#050D1A] py-16 text-white lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left Editorial Copy */}
        <div className="min-w-0 lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            Display Restoration
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From Shattered Glass to{" "}
            <span className="text-gold-gradient">Factory Clarity.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Drag the precision slider to compare a fractured front glass assembly against a calibrated OLED restoration—performed right at your doorstep.
          </p>

          <div className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-slate-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Color-calibrated brightness &amp; responsive multi-touch</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Fresh perimeter seal &amp; sensor alignment check</span>
            </div>
          </div>

          <div className="mt-8">
            <Link
              href="/screen-replacement"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-gold-500 px-6 text-sm font-bold text-navy-950 transition hover:bg-gold-400"
            >
              <span>Check Screen Replacement Price</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Right Photorealistic Draggable Comparison Viewport */}
        <div className="min-w-0 lg:col-span-7">
          <div
            ref={containerRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) updateFromClientX(e.clientX);
            }}
            className="relative mx-auto aspect-[4/3] w-full max-w-2xl cursor-ew-resize select-none overflow-hidden rounded-3xl border border-white/10 bg-[#050D1A] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
          >
            {/* AFTER Layer (Restored Flawless OLED) */}
            <img
              src="/devices/phone-restored.webp"
              alt="Restored flawless OLED smartphone display demonstration"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute right-4 top-4 z-10 rounded-full border border-gold-500/40 bg-navy-950/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold-400 backdrop-blur-md">
              After · Restored
            </span>

            {/* BEFORE Layer (Shattered Glass, Clipped by Slider) */}
            <div
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
              className="pointer-events-none absolute inset-0"
            >
              <img
                src="/devices/phone-damaged.webp"
                alt="Damaged shattered smartphone display demonstration"
                draggable={false}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full border border-red-400/40 bg-black/75 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-300 backdrop-blur-md">
                Before · Damaged
              </span>
            </div>

            {/* Gold Vertical Divider & Handle */}
            <div
              style={{ left: `${position}%` }}
              className="pointer-events-none absolute bottom-0 top-0 z-20 w-0.5 -translate-x-1/2 bg-gold-400 shadow-[0_0_16px_rgba(197,155,67,0.85)]"
            >
              <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-gold-300 bg-navy-950 text-gold-400 shadow-xl">
                <ArrowLeftRight className="h-4 w-4" />
              </div>
            </div>

            {/* Accessible Keyboard Range Input */}
            <input
              type="range"
              min={8}
              max={92}
              value={Math.round(position)}
              onChange={(e) => setPosition(Number(e.target.value))}
              aria-label="Compare damaged before and restored after repair"
              className="sr-only"
            />
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">
            Drag left or right to compare · Illustrative hardware restoration demonstration
          </p>
        </div>
      </div>
    </section>
  );
}
