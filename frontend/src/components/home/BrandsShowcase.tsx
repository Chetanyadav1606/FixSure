"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { BrandBadge } from "@/components/BrandMark";
import type { Brand } from "@/lib/types";

function BrandTiltTile({ brand, index }: { brand: Brand; index: number }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 12,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.35) }}
      className="min-w-0"
    >
      <Link
        href={`/repair-brand/${brand.slug}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
        style={{
          transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="group relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-3.5 text-center backdrop-blur-md hover:border-gold-500/60 sm:p-5"
      >
        {/* Dynamic Cursor Reflection */}
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(197, 155, 67, 0.22), transparent 65%)`,
          }}
        />
        <div className="relative z-10 flex w-full items-center justify-end">
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition group-hover:text-gold-400" />
        </div>
        <div className="relative z-10 my-1">
          <BrandBadge slug={brand.slug} name={brand.name} variant="dark" />
        </div>
        <span className="relative z-10 mt-2 text-xs font-semibold tracking-wide text-slate-200 group-hover:text-white">
          {brand.name}
        </span>
      </Link>
    </motion.div>
  );
}

export function BrandsShowcase({ brands }: { brands: Brand[] }) {
  const [showAll, setShowAll] = useState(false);
  const visibleBrands = showAll ? brands : brands.slice(0, 12);

  return (
    <section className="relative overflow-hidden bg-[#071426] py-16 text-white lg:py-24">
      <div className="bg-arch-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Multi-Brand Hardware Support
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Brands We Service
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              Independent third-party repair service. Brand names identify compatible devices.
            </p>
          </div>

          {brands.length > 12 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="inline-flex items-center gap-1.5 self-start rounded-full border border-gold-500/40 bg-white/5 px-4 py-2 text-xs font-semibold text-gold-400 transition hover:bg-gold-500 hover:text-navy-950 sm:self-auto"
            >
              <span>{showAll ? "Show Top 12 Brands" : `Explore All ${brands.length} Brands`}</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>

        <div className="mt-9 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {visibleBrands.map((b, i) => (
            <BrandTiltTile key={b.id} brand={b} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
