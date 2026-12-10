"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/lib/types";

function BentoTiltCard({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.innerWidth < 1024) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({
      rx: (0.5 - (e.clientY - r.top) / r.height) * 4.5,
      ry: ((e.clientX - r.left) / r.width - 0.5) * 4.5,
    });
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay }}
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function BentoDeviceShowcase({ categories }: { categories: Category[] }) {
  const [focusedSlug, setFocusedSlug] = useState<string>("mobile-repair");
  const mobile = categories.find((c) => c.slug === "mobile-repair");
  const macbook = categories.find((c) => c.slug === "macbook-repair");
  const tablet = categories.find((c) => c.slug === "tablet-repair");
  const watch = categories.find((c) => c.slug === "smartwatch-repair");
  const activeCat = categories.find((c) => c.slug === focusedSlug) || mobile || categories[0];

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
            Device Showroom
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Engineered Care for Every Device
          </h2>
        </div>
        <Link
          href="/iphone-repair"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-700 transition hover:text-navy-900"
        >
          <span>Explore Apple Doorstep Care</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Interactive Category Showroom Spotlight Bar */}
      {categories.length > 0 && activeCat && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFocusedSlug(cat.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeCat.slug === cat.slug
                    ? "bg-[#0B1F3A] text-white"
                    : "bg-[#F9F8F6] text-[#0B1F3A] hover:bg-slate-200/70"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <Link
            href={`/repair/${activeCat.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C59B43] px-4 py-1.5 text-xs font-bold text-[#080F1C] transition hover:bg-[#d8ae56]"
          >
            <span>Book {activeCat.name} Repair</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Asymmetric Cinematic Bento Grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* 1. Mobile Phone — Dominant Obsidian & Bronze Studio Composition */}
        {mobile && (
          <BentoTiltCard className="min-w-0 md:col-span-6 lg:col-span-5">
            <Link
              href={`/repair/${mobile.slug}`}
              className={`group relative flex h-full min-h-[440px] flex-col justify-between overflow-hidden rounded-3xl bg-[#05070B] p-7 text-white shadow-2xl transition ${
                activeCat?.slug === mobile.slug ? "ring-2 ring-[#C59B43]" : ""
              }`}
            >
              {/* Warm Bronze Studio Rim Glow */}
              <div
                className="pointer-events-none absolute -right-16 top-16 h-72 w-72 rounded-full bg-[#C59B43]/15 blur-[95px] transition-opacity duration-500 group-hover:opacity-100"
                aria-hidden="true"
              />

              {/* Oversized Illuminated Typography Behind Product */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-24 select-none text-center font-display text-[4.2rem] font-black leading-none tracking-[0.06em] text-transparent sm:text-[6.8rem]"
                style={{
                  WebkitTextStroke: "1px rgba(197, 155, 67, 0.28)",
                  backgroundImage:
                    "linear-gradient(180deg, rgba(226,190,107,0.22) 0%, rgba(197,155,67,0.02) 100%)",
                  WebkitBackgroundClip: "text",
                }}
              >
                REPAIR
              </span>

              {/* Top Copy */}
              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                    Flagship Smartphones
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {mobile.name}
                  </h3>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-gold-400 transition group-hover:bg-gold-500 group-hover:text-navy-950">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              {/* Photorealistic Titanium Smartphone Render (Seamlessly blended) */}
              <div className="relative z-10 my-2 flex flex-1 items-center justify-center">
                <img
                  src="/devices/smartphone-titanium.webp"
                  alt="Titanium flagship smartphone studio render"
                  style={{
                    WebkitMaskImage:
                      "radial-gradient(ellipse 76% 80% at 50% 50%, #000 55%, transparent 98%)",
                    maskImage:
                      "radial-gradient(ellipse 76% 80% at 50% 50%, #000 55%, transparent 98%)",
                  }}
                  className="h-[295px] w-auto object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04] sm:h-[325px]"
                />
              </div>

              {/* Bottom CTA */}
              <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="text-slate-300">Display, Battery, Camera &amp; Board</span>
                <span className="font-bold text-gold-400">Book Repair →</span>
              </div>
            </Link>
          </BentoTiltCard>
        )}

        {/* Right Asymmetric Stack */}
        <div className="grid min-w-0 gap-5 md:col-span-6 lg:col-span-7">
          {/* 2. MacBook — Midnight-Navy & Silver Studio Composition */}
          {macbook && (
            <BentoTiltCard delay={0.08} className="min-w-0">
              <Link
                href={`/repair/${macbook.slug}`}
                className="group relative flex min-h-[230px] flex-col justify-between overflow-hidden rounded-3xl bg-[#071426] p-7 text-white shadow-xl sm:flex-row sm:items-center"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-6 top-3 select-none font-display text-[2.9rem] font-black tracking-[0.06em] text-white/[0.04] sm:text-[5.2rem]"
                >
                  PRECISION
                </span>

                <div className="relative z-10 max-w-xs">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                    Pro Computing
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
                    {macbook.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">
                    Retina displays, batteries, keyboards &amp; logic board diagnostics.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-gold-400">
                    Configure MacBook Repair <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="relative z-10 mt-4 flex shrink-0 items-center justify-center sm:mt-0">
                  <img
                    src="/devices/macbook-studio.webp"
                    alt="Aluminum flagship laptop studio render"
                    style={{
                      WebkitMaskImage:
                        "radial-gradient(ellipse 80% 80% at 50% 50%, #000 58%, transparent 98%)",
                      maskImage:
                        "radial-gradient(ellipse 80% 80% at 50% 50%, #000 58%, transparent 98%)",
                    }}
                    className="h-44 w-auto object-contain transition-transform duration-700 ease-out group-hover:scale-105 sm:h-52"
                  />
                </div>
              </Link>
            </BentoTiltCard>
          )}

          {/* Bottom 2-Column Split: Tablet & Smartwatch */}
          <div className="grid min-w-0 gap-5 sm:grid-cols-2">
            {/* 3. Tablet — Royal Navy Ambient Glass Composition */}
            {tablet && (
              <BentoTiltCard delay={0.14} className="min-w-0">
                <Link
                  href={`/repair/${tablet.slug}`}
                  className="group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl bg-[#091933] p-6 text-white shadow-xl"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-16 select-none text-center font-display text-[3.5rem] font-black tracking-[0.08em] text-white/[0.05]"
                  >
                    RESTORE
                  </span>
                  <div className="relative z-10 flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400">
                        iPad &amp; Tablets
                      </span>
                      <h3 className="mt-1 font-display text-xl font-bold">{tablet.name}</h3>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-gold-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <div className="relative z-10 mt-3 flex items-center justify-center">
                    <img
                      src="/devices/tablet-pro.webp"
                      alt="Ultra-thin pro tablet studio render"
                      style={{
                        WebkitMaskImage:
                          "radial-gradient(ellipse 78% 80% at 50% 50%, #000 56%, transparent 98%)",
                        maskImage:
                          "radial-gradient(ellipse 78% 80% at 50% 50%, #000 56%, transparent 98%)",
                      }}
                      className="h-44 w-auto object-contain transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                </Link>
              </BentoTiltCard>
            )}

            {/* 4. Smartwatch — Champagne Ivory Macro Studio Composition */}
            {watch && (
              <BentoTiltCard delay={0.2} className="min-w-0">
                <Link
                  href={`/repair/${watch.slug}`}
                  className="group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-3xl border border-gold-500/25 bg-[#EDE4D3] p-6 text-navy-900 shadow-card"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-14 select-none text-center font-display text-[3.4rem] font-black tracking-[0.08em] text-navy-900/[0.06]"
                  >
                    REVIVE
                  </span>
                  <div className="relative z-10 flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-600">
                        Wearables
                      </span>
                      <h3 className="mt-1 font-display text-xl font-bold">{watch.name}</h3>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-navy-900 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <div className="relative z-10 mt-3 flex items-center justify-center">
                    <img
                      src="/devices/smartwatch-titanium.webp"
                      alt="Macro titanium smartwatch studio render"
                      style={{
                        WebkitMaskImage:
                          "radial-gradient(circle at 50% 50%, #000 56%, transparent 96%)",
                        maskImage:
                          "radial-gradient(circle at 50% 50%, #000 56%, transparent 96%)",
                      }}
                      className="h-48 w-48 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                </Link>
              </BentoTiltCard>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
