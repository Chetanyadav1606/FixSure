"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ChevronRight, Search, SlidersHorizontal, Wrench } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandBadge } from "@/components/BrandMark";
import type { Brand, Category, DeviceModel } from "@/lib/types";

export default function CategoryRepairPage() {
  const params = useParams<{ category: string }>();
  const slug = params.category;

  const [category, setCategory] = useState<Category | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [recentModels, setRecentModels] = useState<DeviceModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [brandQuery, setBrandQuery] = useState("");
  const [modelQuery, setModelQuery] = useState("");
  const [sortMode, setSortMode] = useState<"featured" | "alpha">("featured");
  const [showAllBrands, setShowAllBrands] = useState(false);

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);
    Promise.all([
      apiFetch<Category[]>("/catalog/categories"),
      apiFetch<Brand[]>(`/catalog/brands?category_slug=${encodeURIComponent(slug)}`),
      apiFetch<DeviceModel[]>(`/catalog/models?category_slug=${encodeURIComponent(slug)}&limit=60`),
      apiFetch<DeviceModel[]>(`/catalog/models?category_slug=${encodeURIComponent(slug)}&recently_added=true&limit=6`),
    ])
      .then(([cats, brs, mods, recents]) => {
        setCategory(cats.find((c) => c.slug === slug) || null);
        setBrands(brs);
        setModels(mods);
        setRecentModels(recents);
      })
      .catch(() => {
        setErrorMsg("Unable to load device catalog right now. Please try again.");
        setBrands([]);
        setModels([]);
        setRecentModels([]);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const filteredBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    const list = brands.filter((b) => !q || b.name.toLowerCase().includes(q));
    if (sortMode === "alpha") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [brands, brandQuery, sortMode]);

  const popularBrands = useMemo(
    () => filteredBrands.filter((b) => (b.model_count ?? 0) > 0),
    [filteredBrands]
  );

  const visibleBrands = useMemo(() => {
    if (brandQuery.trim() || showAllBrands || popularBrands.length === 0) {
      return filteredBrands;
    }
    return filteredBrands.slice(0, 14);
  }, [filteredBrands, brandQuery, showAllBrands, popularBrands.length]);

  const filteredModels = useMemo(() => {
    const q = modelQuery.trim().toLowerCase();
    if (!q) return models.slice(0, 12);
    return models.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.brand_name || "").toLowerCase().includes(q) ||
        (m.series || "").toLowerCase().includes(q)
    );
  }, [models, modelQuery]);

  const bannerMedia = useMemo(() => {
    if (slug.includes("macbook")) {
      return { src: "/devices/macbook-studio.webp", alt: "MacBook Pro hardware studio view" };
    }
    if (slug.includes("tablet")) {
      return { src: "/devices/tablet-pro.webp", alt: "Pro tablet studio view" };
    }
    if (slug.includes("watch")) {
      return { src: "/devices/smartwatch-titanium.webp", alt: "Titanium smartwatch studio view" };
    }
    return { src: "/devices/smartphone-titanium.webp", alt: "Flagship smartphone studio view" };
  }, [slug]);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-8 sm:px-6 lg:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/" className="hover:text-navy-900">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-navy-900">{category?.name || "Device Repair"}</span>
      </nav>

      {/* Balanced Category Banner — Seamless Product Integration */}
      <div className="relative mt-4 grid items-center gap-6 overflow-hidden rounded-3xl bg-[#050D1A] px-6 py-8 text-white shadow-2xl md:grid-cols-12 md:px-10 md:py-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-[#C59B43]/15 blur-[95px]"
        />
        <div className="relative z-10 min-w-0 md:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C59B43]">
            Doorstep &amp; Pick-Up Care
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.6rem]">
            Repair Your {category?.name || "Device"}
          </h1>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {category?.description || "Select your device brand below to view model-specific INR repair pricing."}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href="#brand-directory"
              className="inline-flex items-center gap-2 rounded-full bg-[#C59B43] px-5 py-2.5 text-xs font-bold text-[#080F1C] transition hover:bg-[#d8ae56]"
            >
              <span>Browse {brands.length || ""} Brands</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/contact?subject=Custom+Repair+Quote"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white transition hover:border-[#C59B43]/60 hover:text-[#C59B43]"
            >
              <span>Request Custom Quote</span>
            </Link>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-center md:col-span-5">
          <div className="relative flex h-48 w-full max-w-[280px] items-center justify-center sm:h-56">
            <img
              src={bannerMedia.src}
              alt={bannerMedia.alt}
              className="h-full w-full object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_48%,transparent_96%)]"
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* Popular Brands with Live Published Models */}
      {!loading && popularBrands.length > 0 && !brandQuery.trim() && (
        <section className="mt-10">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C59B43]">
                Instant Pricing Available
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-navy-900">Popular Brands</h2>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
            {popularBrands.map((b) => (
              <Link
                key={b.id}
                href={`/repair-brand/${b.slug}?category=${encodeURIComponent(slug)}`}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-4 text-center shadow-card transition hover:-translate-y-0.5 hover:border-[#C59B43]/60 hover:shadow-card-hover"
              >
                <BrandBadge slug={b.slug} name={b.name} logoUrl={b.logo_url} />
                <span className="text-xs font-semibold text-navy-900 sm:text-sm">{b.name}</span>
                <span className="text-[10px] font-medium text-slate-500">
                  {b.model_count} {b.model_count === 1 ? "model" : "models"}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Complete Brand Directory with Search, Sort & Show All */}
      <section id="brand-directory" className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">All Supported Brands</h2>
            <p className="mt-1 text-xs text-slate-600">
              Select a brand to check published models or request a custom doorstep repair quote.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={brandQuery}
                onChange={(e) => setBrandQuery(e.target.value)}
                placeholder="Search brand..."
                aria-label="Search brands"
                className="w-full rounded-full border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-navy-900 placeholder:text-slate-400 focus:border-[#C59B43] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setSortMode((m) => (m === "featured" ? "alpha" : "featured"))}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 transition hover:border-navy-900"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{sortMode === "alpha" ? "A–Z" : "Featured"}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : errorMsg ? null : visibleBrands.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            No matching brand found for &ldquo;{brandQuery}&rdquo;. You can still request a custom quote below.
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7">
              {visibleBrands.map((b) => {
                const hasModels = (b.model_count ?? 0) > 0;
                const href = hasModels
                  ? `/repair-brand/${b.slug}?category=${encodeURIComponent(slug)}`
                  : `/contact?subject=${encodeURIComponent(`Custom Repair Quote - ${b.name}`)}`;
                return (
                  <Link
                    key={b.id}
                    href={href}
                    className="group flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white p-3.5 text-center shadow-card transition hover:-translate-y-0.5 hover:border-[#C59B43]/60 hover:shadow-card-hover"
                  >
                    <BrandBadge slug={b.slug} name={b.name} logoUrl={b.logo_url} />
                    <span className="text-xs font-semibold text-navy-900 sm:text-sm">{b.name}</span>
                    <span className="text-[10px] font-medium text-slate-500">
                      {hasModels ? `${b.model_count} models` : "Quote on request"}
                    </span>
                  </Link>
                );
              })}
            </div>

            {!brandQuery.trim() && filteredBrands.length > 14 && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllBrands((v) => !v)}
                  className="rounded-full border border-navy-900/20 bg-white px-5 py-2 text-xs font-semibold text-navy-900 transition hover:border-navy-900"
                >
                  {showAllBrands ? "Show Fewer Brands" : `Show All ${filteredBrands.length} Brands`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Models Section with Search */}
      {models.length > 0 && (
        <section className="mt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-xl font-bold text-navy-900">
              {modelQuery.trim() ? "Matching Device Models" : `Popular ${category?.name || ""} Models`}
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={modelQuery}
                onChange={(e) => setModelQuery(e.target.value)}
                placeholder="Filter device models..."
                aria-label="Filter device models"
                className="w-full rounded-full border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-navy-900 placeholder:text-slate-400 focus:border-[#C59B43] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredModels.map((m) => (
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

      {/* Recently Added Devices */}
      {recentModels.length > 0 && !modelQuery.trim() && (
        <section className="mt-12">
          <h2 className="font-display text-lg font-bold text-navy-900">Recently Added Devices</h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {recentModels.map((m) => (
              <Link
                key={m.id}
                href={`/brand-issues/${m.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-sm transition hover:border-[#C59B43] hover:text-royal-700"
              >
                <span>{m.name}</span>
                <ArrowRight className="h-3 w-3 text-[#C59B43]" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Can't Find Your Device? Custom Repair Quote */}
      <section className="mt-12 rounded-3xl border border-[#C59B43]/30 bg-[#080F1C] p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#C59B43]">
              <Wrench className="h-3.5 w-3.5" />
              <span>Can&apos;t Find Your Device?</span>
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold sm:text-2xl">
              Request a Custom Repair Quote
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Share your exact brand, model number, and issue. Our technician desk will verify parts availability and provide a transparent quote.
            </p>
          </div>
          <Link
            href={`/contact?subject=${encodeURIComponent(`Custom Repair Quote (${category?.name || slug})`)}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#C59B43] px-6 py-3 text-xs font-bold text-[#080F1C] transition hover:bg-[#d8ae56]"
          >
            <span>Request Custom Quote</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
