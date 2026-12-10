"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandBadge } from "@/components/BrandMark";
import type { Brand, Category, DeviceModel } from "@/lib/types";

export default function CategoryRepairPage() {
  const params = useParams<{ category: string }>();
  const slug = params.category;

  const [category, setCategory] = useState<Category | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch<Category[]>("/catalog/categories"),
      apiFetch<Brand[]>(`/catalog/brands?category_slug=${encodeURIComponent(slug)}`),
      apiFetch<DeviceModel[]>(`/catalog/models?category_slug=${encodeURIComponent(slug)}&limit=12`),
    ])
      .then(([cats, brs, mods]) => {
        setCategory(cats.find((c) => c.slug === slug) || null);
        setBrands(brs);
        setModels(mods);
      })
      .catch(() => {
        setBrands([]);
        setModels([]);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/" className="hover:text-navy-900">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-navy-900">{category?.name || "Device Repair"}</span>
      </nav>

      {/* Header */}
      <div className="relative mt-5 flex flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-[#050D1A] p-6 text-white shadow-2xl sm:flex-row sm:items-center sm:p-9">
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
            Doorstep &amp; Pick-Up Care
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold sm:text-4xl">
            Repair Your {category?.name || "Device"}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            {category?.description || "Select your device brand below to view model-specific INR repair pricing."}
          </p>
        </div>
        <div className="relative z-10 shrink-0">
          {slug.includes("macbook") ? (
            <img src="/devices/macbook-studio.webp" alt="MacBook repair" className="h-32 w-auto object-contain mix-blend-lighten" />
          ) : slug.includes("tablet") ? (
            <img src="/devices/tablet-pro.webp" alt="Tablet repair" className="h-32 w-auto object-contain mix-blend-lighten" />
          ) : slug.includes("watch") ? (
            <img src="/devices/smartwatch-titanium.webp" alt="Smartwatch repair" className="h-28 w-28 rounded-2xl object-cover" />
          ) : (
            <img src="/devices/smartphone-titanium.webp" alt="Mobile repair" className="h-36 w-auto object-contain mix-blend-lighten" />
          )}
        </div>
      </div>

      {/* Brands Grid */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-navy-900">Select Brand</h2>
        {loading ? (
          <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={`/repair-brand/${b.slug}?category=${encodeURIComponent(slug)}`}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-white p-4 text-center shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <BrandBadge slug={b.slug} name={b.name} />
                <span className="text-xs font-semibold text-navy-900 sm:text-sm">{b.name}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Models */}
      {models.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold text-navy-900">
            Popular {category?.name} Models
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {models.map((m) => (
              <Link
                key={m.id}
                href={`/brand-issues/${m.slug}`}
                className="group flex flex-col justify-between rounded-2xl bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-600">
                    {m.brand_name}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-navy-900">
                    {m.name}
                  </h3>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-royal-700">
                  <span>View Repair Prices</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
