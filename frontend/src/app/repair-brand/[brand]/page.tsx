"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandBadge } from "@/components/BrandMark";
import type { Brand, DeviceModel } from "@/lib/types";

function BrandModelsContent() {
  const params = useParams<{ brand: string }>();
  const searchParams = useSearchParams();
  const brandSlug = params.brand.toLowerCase();
  const categoryFilter = searchParams.get("category") || "";

  const [brand, setBrand] = useState<Brand | null>(null);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [selectedSeries, setSelectedSeries] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ brand_slug: brandSlug, limit: "100" });
    if (categoryFilter) qs.set("category_slug", categoryFilter);

    Promise.all([
      apiFetch<Brand[]>("/catalog/brands"),
      apiFetch<DeviceModel[]>(`/catalog/models?${qs.toString()}`),
    ])
      .then(([brs, mods]) => {
        setBrand(brs.find((b) => b.slug === brandSlug) || null);
        setModels(mods);
      })
      .finally(() => setLoading(false));
  }, [brandSlug, categoryFilter]);

  const seriesList = useMemo(() => {
    const s = new Set<string>();
    models.forEach((m) => {
      if (m.series) s.add(m.series);
    });
    return ["ALL", ...Array.from(s)];
  }, [models]);

  const filtered = useMemo(() => {
    return models.filter((m) => {
      const matchSeries = selectedSeries === "ALL" || m.series === selectedSeries;
      const matchQ = !query.trim() || m.name.toLowerCase().includes(query.trim().toLowerCase());
      return matchSeries && matchQ;
    });
  }, [models, selectedSeries, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/" className="hover:text-navy-900">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/repair/mobile-repair" className="hover:text-navy-900">Repair</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-navy-900">{brand?.name || brandSlug}</span>
      </nav>

      <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <BrandBadge slug={brandSlug} name={brand?.name || brandSlug} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
              Select Your Model
            </p>
            <h1 className="font-display text-2xl font-bold text-navy-900">
              {brand?.name || brandSlug} Repair & Replacement
            </h1>
          </div>
        </div>

        <div className="flex h-11 w-full items-center rounded-full border border-slate-200 bg-ivory px-4 sm:w-72">
          <Search className="mr-2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your model..."
            className="w-full bg-transparent text-sm text-navy-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Series Filter Pills */}
      {seriesList.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {seriesList.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedSeries(s)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedSeries === s
                  ? "bg-navy-900 text-white"
                  : "border border-slate-200 bg-white text-navy-900 hover:border-gold-500"
              }`}
            >
              {s === "ALL" ? "All Models" : s}
            </button>
          ))}
        </div>
      )}

      {/* Models Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-navy-900">
            No models matched your filter.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or contact our team for custom model support.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((m) => (
            <Link
              key={m.id}
              href={`/brand-issues/${m.slug}`}
              className="group flex flex-col justify-between rounded-2xl bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div>
                {m.series && (
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-600">
                    {m.series}
                  </span>
                )}
                <h3 className="mt-1 font-display text-base font-bold text-navy-900">
                  {m.name}
                </h3>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-royal-700">
                <span>View Issues</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BrandModelsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">Loading models...</div>}>
      <BrandModelsContent />
    </Suspense>
  );
}
