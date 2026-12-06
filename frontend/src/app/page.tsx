"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import { CinematicHero } from "@/components/home/CinematicHero";
import { BentoDeviceShowcase } from "@/components/home/BentoDeviceShowcase";
import type { Brand, Category } from "@/lib/types";

const BeforeAfterSlider = dynamic(
  () => import("@/components/home/BeforeAfterSlider").then((m) => m.BeforeAfterSlider),
  { ssr: false }
);
const ExplodedPhone3D = dynamic(
  () => import("@/components/home/ExplodedPhone3D").then((m) => m.ExplodedPhone3D),
  { ssr: false }
);
const BrandsShowcase = dynamic(
  () => import("@/components/home/BrandsShowcase").then((m) => m.BrandsShowcase),
  { ssr: false }
);
const BrandFilmSection = dynamic(
  () => import("@/components/home/BrandFilmSection").then((m) => m.BrandFilmSection),
  { ssr: false }
);
const CraftsmanshipSection = dynamic(
  () => import("@/components/home/CraftsmanshipSection").then((m) => m.CraftsmanshipSection),
  { ssr: false }
);
const FaqContactSection = dynamic(
  () => import("@/components/home/FaqContactSection").then((m) => m.FaqContactSection),
  { ssr: false }
);

export default function HomePage() {
  const { siteConfig } = useFixSure();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  useEffect(() => {
    apiFetch<Category[]>("/catalog/categories").then(setCategories).catch(() => {});
    apiFetch<Brand[]>("/catalog/brands").then(setBrands).catch(() => {});
  }, []);

  const testimonials = siteConfig?.testimonials;

  return (
    <div>
      {/* 1. Cinematic Flagship Hero */}
      <CinematicHero />

      {/* 2. Asymmetric Bento Device Showcase */}
      <BentoDeviceShowcase categories={categories} />

      {/* 3. Interactive Before & After Repair Slider */}
      <BeforeAfterSlider />

      {/* 4. Scroll-Driven 3D Exploded Smartphone Experience */}
      <ExplodedPhone3D />

      {/* 5. 3D-Tilt Interactive Brands Showcase (All Live Catalog Brands) */}
      <BrandsShowcase brands={brands} />

      {/* 6. Brand Commercial Section ("From Broken to Better.") */}
      <BrandFilmSection />

      {/* 7. Scroll-Driven Journey & Precision Craftsmanship */}
      <CraftsmanshipSection />

      {/* 7. Conditional Genuine Customer Testimonials */}
      {testimonials?.enabled && testimonials.items.length > 0 && (
        <section className="border-t border-slate-200/70 bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Verified Customer Experiences
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {testimonials.items.map((t, i) => (
                <div key={i} className="rounded-2xl bg-ivory p-6 shadow-card">
                  <p className="text-sm leading-relaxed text-navy-900">“{t.quote}”</p>
                  <div className="mt-4 text-xs font-semibold text-gold-600">
                    {t.name} · {t.city} ({t.device})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. FAQ & Get in Touch */}
      <FaqContactSection />
    </div>
  );
}
