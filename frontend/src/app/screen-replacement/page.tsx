"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MonitorSmartphone, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandBadge } from "@/components/BrandMark";
import type { Brand } from "@/lib/types";

export default function ScreenReplacementPage() {
  const [brands, setBrands] = useState<Brand[]>([]);

  useEffect(() => {
    apiFetch<Brand[]>("/catalog/brands").then(setBrands).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-navy-900 p-8 text-white">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-white/5 px-3 py-1 text-xs font-semibold text-gold-400">
          <MonitorSmartphone className="h-4 w-4" />
          <span>Precision Display Care</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
          Screen Repair & Replacement at Your Doorstep
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
          Cracked glass, unresponsive touch, or dead display pixels—select your smartphone brand to view exact model pricing and book a doorstep visit.
        </p>
        <div className="mt-5 flex items-center gap-2 text-xs text-gold-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Post-repair touch, brightness, and sensor verification before payment.</span>
        </div>
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-navy-900">
        Choose Your Device Brand
      </h2>
      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {brands.map((b) => (
          <Link
            key={b.id}
            href={`/repair-brand/${b.slug}`}
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-white p-4 text-center shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <BrandBadge slug={b.slug} name={b.name} />
            <span className="text-xs font-semibold text-navy-900 sm:text-sm">{b.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
