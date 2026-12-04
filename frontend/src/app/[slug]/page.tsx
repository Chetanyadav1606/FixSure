"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ArrowRight, CheckCircle2, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Brand, City } from "@/lib/types";

const PREFIX = "mobile-phone-repair-in-";

export default function CityRepairLandingPage() {
  const params = useParams<{ slug: string }>();
  const rawSlug = params.slug || "";

  const [city, setCity] = useState<City | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [checked, setChecked] = useState(false);
  const { setSelectedCity } = useFixSure();

  const isCityRoute = rawSlug.startsWith(PREFIX);
  const citySlug = isCityRoute ? rawSlug.slice(PREFIX.length) : "";

  useEffect(() => {
    if (!isCityRoute) {
      setChecked(true);
      return;
    }
    Promise.all([apiFetch<City[]>("/locations/cities"), apiFetch<Brand[]>("/catalog/brands")])
      .then(([citiesList, brandsList]) => {
        const match = citiesList.find((c) => c.slug === citySlug) || null;
        setCity(match);
        if (match) setSelectedCity(match);
        setBrands(brandsList);
      })
      .finally(() => setChecked(true));
  }, [isCityRoute, citySlug, setSelectedCity]);

  if (checked && (!isCityRoute || !city)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-white/5 px-3 py-1 text-xs font-semibold text-gold-400">
          <MapPin className="h-3.5 w-3.5" />
          <span>{city ? `${city.name}, ${city.state}` : "Loading City..."}</span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
          Doorstep Mobile & Device Repair in {city?.name || "..."}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Book a verified FixSure technician at your home or office in {city?.name}. Upfront INR pricing, pincode-verified availability, and pay-after-service convenience.
        </p>
        <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-300">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            Doorstep & Pick-Up Coverage
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            Transparent INR Quotes
          </span>
        </div>
        <div className="mt-7">
          <Link
            href="/repair/mobile-repair"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-500 px-6 text-sm font-bold text-navy-950 transition hover:bg-gold-400"
          >
            <span>Select Your Device</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-navy-900">
        Popular Brands Serviced in {city?.name}
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {brands.slice(0, 12).map((b) => (
          <Link
            key={b.id}
            href={`/repair-brand/${b.slug}`}
            className="rounded-xl bg-white p-4 text-center text-sm font-semibold text-navy-900 shadow-card transition hover:border-gold-500 hover:shadow-card-hover"
          >
            {b.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
