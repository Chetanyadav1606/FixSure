"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import { CinematicOpening } from "@/components/home/CinematicOpening";
import { GoldenCircuitProgress } from "@/components/home/GoldenCircuitProgress";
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
const CustomerReviewsSection = dynamic(
  () => import("@/components/home/CustomerReviewsSection").then((m) => m.CustomerReviewsSection),
  { ssr: false }
);
const FaqContactSection = dynamic(
  () => import("@/components/home/FaqContactSection").then((m) => m.FaqContactSection),
  { ssr: false }
);

const DEFAULT_ORDER = [
  "hero",
  "device_categories",
  "before_after",
  "hardware_explorer",
  "brands_showcase",
  "brand_film",
  "craftsmanship",
  "faq_contact",
];

export default function HomePage() {
  const { siteConfig } = useFixSure();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  useEffect(() => {
    apiFetch<Category[]>("/catalog/categories").then(setCategories).catch(() => {});
    apiFetch<Brand[]>("/catalog/brands").then(setBrands).catch(() => {});
  }, []);

  const testimonials = siteConfig?.testimonials;
  const wx = siteConfig?.website_experience;
  const order = useMemo(() => {
    const configured = wx?.section_order;
    if (!configured || configured.length === 0) return DEFAULT_ORDER;
    const missing = DEFAULT_ORDER.filter((id) => !configured.includes(id));
    return [...configured, ...missing];
  }, [wx?.section_order]);

  const isVisible = (key: string) => wx?.section_visibility?.[key] !== false;

  const sectionMap: Record<string, React.ReactNode> = {
    hero: <CinematicHero key="hero" />,
    device_categories: <BentoDeviceShowcase key="device_categories" categories={categories} />,
    before_after: <BeforeAfterSlider key="before_after" />,
    hardware_explorer: <ExplodedPhone3D key="hardware_explorer" />,
    brands_showcase: <BrandsShowcase key="brands_showcase" brands={brands} />,
    brand_film: <BrandFilmSection key="brand_film" />,
    craftsmanship: <CraftsmanshipSection key="craftsmanship" />,
    faq_contact: (
      <React.Fragment key="faq_contact">
        <CustomerReviewsSection />
        {testimonials?.enabled && testimonials.items.length > 0 && (
          <section className="border-t border-slate-200/70 bg-white py-14">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="font-display text-2xl font-bold text-navy-900">
                Verified Customer Experiences
              </h2>
              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {testimonials.items.map((t, i) => (
                  <div key={i} className="rounded-2xl bg-ivory p-6 shadow-card">
                    <p className="text-sm leading-relaxed text-navy-900">&ldquo;{t.quote}&rdquo;</p>
                    <div className="mt-4 text-xs font-semibold text-gold-600">
                      {t.name} · {t.city} ({t.device})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
        <FaqContactSection />
      </React.Fragment>
    ),
  };

  return (
    <div>
      <CinematicOpening />
      <GoldenCircuitProgress />
      {order.filter((key) => isVisible(key) && sectionMap[key]).map((key) => sectionMap[key])}
    </div>
  );
}
