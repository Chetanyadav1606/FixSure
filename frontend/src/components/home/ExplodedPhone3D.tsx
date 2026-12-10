"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useAnimationMode } from "@/lib/motion";
import {
  ArrowRight,
  BatteryCharging,
  Camera,
  Cpu,
  Layers,
  MonitorSmartphone,
  Plug,
  RotateCcw,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";

interface ExplorerComponent {
  id: string;
  label: string;
  layerTag: string;
  issueHint: string;
  purpose: string;
  symptoms: string;
  serviceName: string;
  xPct: number;
  yPct: number;
  icon: React.ComponentType<{ className?: string }>;
}

const HARDWARE_COMPONENTS: ExplorerComponent[] = [
  {
    id: "display",
    label: "Display Assembly",
    layerTag: "Layer 01",
    issueHint: "screen",
    purpose: "Tempered cover glass, oleophobic coating, and OLED touch digitizer calibrated for color and touch accuracy.",
    symptoms: "Cracked glass, dead touch zones, green/pink vertical lines, or black screen.",
    serviceName: "Screen & Display Replacement",
    xPct: 50,
    yPct: 30,
    icon: MonitorSmartphone,
  },
  {
    id: "camera",
    label: "Camera Module",
    layerTag: "Layer 02",
    issueHint: "camera",
    purpose: "Multi-lens optical sensor array and sapphire lens cover protected against dust and vibration.",
    symptoms: "Cracked camera glass, blurry autofocus, black spots, or OIS shake.",
    serviceName: "Camera & Lens Replacement",
    xPct: 31,
    yPct: 17,
    icon: Camera,
  },
  {
    id: "motherboard",
    label: "Motherboard",
    layerTag: "Layer 03",
    issueHint: "motherboard",
    purpose: "Multi-layer logic board, power management ICs, and RF shields serviced under ESD-safe conditions.",
    symptoms: "No power, boot loop, network drop, or liquid-damage short circuit.",
    serviceName: "Logic Board & Diagnostics",
    xPct: 35,
    yPct: 38,
    icon: Cpu,
  },
  {
    id: "battery",
    label: "Battery",
    layerTag: "Layer 04",
    issueHint: "battery",
    purpose: "High-cycle lithium-ion cell with factory adhesive strips and thermal sensor validation.",
    symptoms: "Rapid battery drain, sudden shutdowns, overheating, or swollen back panel.",
    serviceName: "Battery Replacement",
    xPct: 58,
    yPct: 54,
    icon: BatteryCharging,
  },
  {
    id: "speaker",
    label: "Speaker",
    layerTag: "Layer 05",
    issueHint: "speaker",
    purpose: "Precision acoustic chamber and earpiece/bottom speaker mesh for clear voice and media output.",
    symptoms: "Crackling audio, muffled calls, or zero ringtone sound.",
    serviceName: "Speaker & Mic Repair",
    xPct: 32,
    yPct: 76,
    icon: Volume2,
  },
  {
    id: "charging-port",
    label: "Charging Port",
    layerTag: "Layer 06",
    issueHint: "charging",
    purpose: "USB-C or Lightning flex connector assembly handling fast-charge negotiation and data sync.",
    symptoms: "Loose cable fit, slow charging, or device not detected by charger.",
    serviceName: "Charging Port Replacement",
    xPct: 50,
    yPct: 87,
    icon: Plug,
  },
  {
    id: "rear-glass",
    label: "Rear Glass",
    layerTag: "Layer 07",
    issueHint: "back",
    purpose: "Reinforced rear glass housing protecting wireless charging coils and internal chassis seals.",
    symptoms: "Shattered back glass, sharp edges, or wireless charging interruption.",
    serviceName: "Back Glass Replacement",
    xPct: 70,
    yPct: 72,
    icon: Layers,
  },
];

const SCROLL_STAGES = [
  { range: "0–20%", title: "Every device has a story.", desc: "A flagship smartphone enters our ESD-safe diagnostic bench." },
  { range: "20–40%", title: "We look beyond the surface.", desc: "Damaged front glass separates cleanly to expose internal modules." },
  { range: "40–60%", title: "Precision in every component.", desc: "OLED, camera optics, logic board, battery, and flex assemblies inspected." },
  { range: "60–80%", title: "Professional care. Intelligent solutions.", desc: "Damaged parts are replaced with calibrated OEM-grade components." },
  { range: "80–100%", title: "Engineered to restore.", desc: "Components reassemble and pass full multi-point verification." },
];

export function ExplodedPhone3D() {
  const { siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const wx = siteConfig?.website_experience;
  const explorerCfg = wx?.hardware_explorer;

  const [selectedId, setSelectedId] = useState<string>("display");
  const [exploded, setExploded] = useState(true);
  const [catalogIssues, setCatalogIssues] = useState<
    Array<{ name: string; slug: string; description?: string; warranty_days: number }>
  >([]);

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Scroll-driven GPU transforms (no React state updates on scroll)
  const phoneRotateY = useTransform(scrollYProgress, [0.1, 0.5, 0.9], [-8, 4, -4]);
  const stageScale = useTransform(scrollYProgress, [0.05, 0.5, 0.95], [0.94, 1.04, 0.98]);
  const damagedOpacity = useTransform(scrollYProgress, [0.08, 0.25, 0.38], [1, 1, 0]);
  const explodedOpacity = useTransform(scrollYProgress, [0.22, 0.42, 0.68, 0.82], [0, 1, 1, 0]);
  const restoredOpacity = useTransform(scrollYProgress, [0.7, 0.86, 1], [0, 1, 1]);

  useEffect(() => {
    apiFetch<Array<{ name: string; slug: string; description?: string; warranty_days: number }>>("/catalog/issues")
      .then(setCatalogIssues)
      .catch(() => {});
  }, []);

  const selected = useMemo(
    () => HARDWARE_COMPONENTS.find((c) => c.id === selectedId) || HARDWARE_COMPONENTS[0],
    [selectedId]
  );

  const matchedIssue = useMemo(
    () =>
      catalogIssues.find((i) =>
        `${i.name} ${i.slug}`.toLowerCase().includes(selected.issueHint)
      ),
    [catalogIssues, selected.issueHint]
  );

  if (explorerCfg?.enabled === false) return null;

  const ActiveIcon = selected.icon;
  const animationsEnabled = mode !== "essential";

  return (
    <section
      ref={sectionRef}
      id="explore-device"
      className="border-y border-slate-200/80 bg-[#F9F8F6] py-16 text-[#0B1F3A] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C59B43]">
              {explorerCfg?.eyebrow || "PRECISION IN EVERY COMPONENT."}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              {explorerCfg?.heading || "Engineered to Restore."}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {explorerCfg?.description ||
                "Scroll through the disassembly sequence or select any internal component to inspect symptoms and FixSure repair coverage."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#0B1F3A]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] shadow-sm transition hover:border-[#C59B43] sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#C59B43]" />
            <span>{exploded ? "Assemble View" : "Explode Layers"}</span>
          </button>
        </div>

        <div className="mt-10 grid items-center gap-8 lg:grid-cols-12">
          {/* Interactive Internal Smartphone Hardware Stage (Sticky on Desktop) */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <motion.div
              style={animationsEnabled ? { rotateY: phoneRotateY, scale: stageScale, transformPerspective: 1100 } : undefined}
              className="relative mx-auto flex h-[480px] w-full max-w-[380px] items-center justify-center overflow-hidden rounded-3xl bg-[#080F1C] p-4 shadow-2xl"
            >
              {/* Photorealistic Scroll-Driven Layers (Damaged -> Exploded Hardware -> Restored) */}
              {animationsEnabled && exploded ? (
                <>
                  <motion.img
                    src="/devices/phone-damaged.webp"
                    alt="Damaged smartphone display"
                    style={{ opacity: damagedOpacity }}
                    className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_62%,transparent_98%)]"
                  />
                  <motion.img
                    src="/devices/phone-exploded-studio.jpg"
                    alt="Exploded smartphone internal hardware"
                    style={{ opacity: explodedOpacity }}
                    className="absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_66%,transparent_98%)]"
                  />
                  <motion.img
                    src="/devices/phone-restored.webp"
                    alt="Restored smartphone display"
                    style={{ opacity: restoredOpacity }}
                    className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_62%,transparent_98%)]"
                  />
                </>
              ) : (
                <img
                  src={exploded ? "/devices/phone-exploded-studio.jpg" : "/devices/phone-restored.webp"}
                  alt={exploded ? "Exploded smartphone internal hardware" : "Restored smartphone display"}
                  className="h-full w-full object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_64%,transparent_98%)]"
                />
              )}

              {/* Accurately Positioned Interactive Hardware Hotspots */}
              {HARDWARE_COMPONENTS.map((comp) => {
                const isSelected = comp.id === selected.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setSelectedId(comp.id)}
                    aria-label={`Inspect ${comp.label}`}
                    aria-pressed={isSelected}
                    style={{ left: `${comp.xPct}%`, top: `${comp.yPct}%` }}
                    className={`absolute z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[11px] font-bold transition focus:outline-none focus:ring-2 focus:ring-[#C59B43] ${
                      isSelected
                        ? "scale-110 border-[#080F1C] bg-[#C59B43] text-[#080F1C] shadow-lg"
                        : "border-[#C59B43]/80 bg-[#0B1F3A]/95 text-[#C59B43] hover:scale-105"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-current" />
                  </button>
                );
              })}
            </motion.div>
          </div>

          {/* Component Selector Pills + Detailed Information Panel */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Smartphone internal components">
              {HARDWARE_COMPONENTS.map((comp) => {
                const active = comp.id === selected.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(comp.id)}
                    className={`rounded-full px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#C59B43] ${
                      active
                        ? "bg-[#0B1F3A] text-white shadow-sm"
                        : "border border-slate-200 bg-white text-[#0B1F3A] hover:border-[#C59B43]"
                    }`}
                  >
                    {comp.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B1F3A] text-[#C59B43]">
                    <ActiveIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C59B43]">
                      {selected.layerTag}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#0B1F3A] sm:text-2xl">
                      {selected.label}
                    </h3>
                  </div>
                </div>
                {matchedIssue && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {matchedIssue.warranty_days}-Day Warranty
                  </span>
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#F9F8F6] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Component Purpose
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#0B1F3A] sm:text-sm">
                    {selected.purpose}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F9F8F6] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Common Repair Symptoms
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#0B1F3A] sm:text-sm">
                    {selected.symptoms}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Relevant Repair Service
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#0B1F3A]">
                    {matchedIssue?.name || selected.serviceName}
                  </p>
                </div>
                <Link
                  href="/repair/mobile-repair"
                  className="inline-flex items-center gap-2 rounded-full bg-[#C59B43] px-5 py-2.5 text-xs font-bold text-[#080F1C] transition hover:bg-[#d8ae56]"
                >
                  <span>Select Device &amp; Check Price</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
        {/* 5-Stage Scroll-Driven Disassembly Narrative */}
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SCROLL_STAGES.map((st) => (
            <div
              key={st.range}
              className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C59B43]">
                {st.range}
              </span>
              <h3 className="mt-1 font-display text-sm font-bold text-[#0B1F3A]">{st.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{st.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
