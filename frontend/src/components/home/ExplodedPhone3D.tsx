"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BatteryCharging,
  Camera,
  Clock,
  Cpu,
  Layers,
  MonitorSmartphone,
  Plug,
  ShieldCheck,
} from "lucide-react";

const COMPONENTS = [
  {
    id: "screen",
    label: "OLED Display Assembly",
    tag: "Layer 01 · Front Glass",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary:
      "Complete front glass & OLED display replacement with brightness calibration, oleophobic coating, and multi-touch verification.",
    href: "/screen-replacement",
    icon: MonitorSmartphone,
  },
  {
    id: "camera",
    label: "Pro Camera Array",
    tag: "Layer 02 · Optics",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary:
      "Precision sapphire lens glass and optical sensor module service eliminating focus jitter, haze, or cracked camera rings.",
    href: "/repair/mobile-repair",
    icon: Camera,
  },
  {
    id: "board",
    label: "Logic Board & Power IC",
    tag: "Layer 03 · Mainboard",
    duration: "Pick & Drop Lab",
    warranty: "90-day warranty",
    summary:
      "Microscope-assisted IC diagnostics, ultrasonic water-damage cleaning, and component-level micro-soldering.",
    href: "/repair/mobile-repair",
    icon: Cpu,
  },
  {
    id: "battery",
    label: "High-Cycle Battery Cell",
    tag: "Layer 04 · Power",
    duration: "~40 mins",
    warranty: "90-day warranty",
    summary:
      "Restores peak endurance and thermal stability with fresh factory-grade adhesive strips and health diagnostics.",
    href: "/repair/mobile-repair",
    icon: BatteryCharging,
  },
  {
    id: "port",
    label: "Titanium Frame & USB-C",
    tag: "Layer 05 · Chassis & Port",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary:
      "Fixes loose USB-C / Lightning connectors, slow charging, and rear housing restoration.",
    href: "/repair/mobile-repair",
    icon: Plug,
  },
];

export function ExplodedPhone3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();
  const [activeId, setActiveId] = useState<string>("screen");
  const [manualExplode, setManualExplode] = useState<boolean | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Smoothly explodes in the middle of the scroll, then reassembles at the end
  const scrollSpread = useTransform(scrollYProgress, [0.1, 0.45, 0.65, 0.92], [0, 1, 1, 0]);
  const layer1Y = useTransform(scrollSpread, [0, 1], [0, -108]);
  const layer2Y = useTransform(scrollSpread, [0, 1], [0, -54]);
  const layer3Y = useTransform(scrollSpread, [0, 1], [0, 0]);
  const layer4Y = useTransform(scrollSpread, [0, 1], [0, 56]);
  const layer5Y = useTransform(scrollSpread, [0, 1], [0, 112]);

  const activePart = COMPONENTS.find((c) => c.id === activeId) || COMPONENTS[0];
  const ActiveIcon = activePart.icon;

  const getStaticOffset = (idx: number) => {
    if (manualExplode === false) return 0;
    const offsets = [-96, -48, 0, 48, 96];
    return offsets[idx] || 0;
  };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-y border-slate-200/70 bg-white py-16 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              Interactive 3D Hardware Architecture
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Precision Engineering, Inside &amp; Out
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Scroll to separate the internal layers—or select any module to inspect repair turnaround, warranty, and pricing.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setManualExplode((prev) => (prev === null ? false : !prev))}
            className="inline-flex items-center gap-2 self-start rounded-full border border-navy-900/20 bg-ivory px-4 py-2 text-xs font-semibold text-navy-900 transition hover:border-gold-500 hover:bg-gold-100 sm:self-auto"
          >
            <Layers className="h-3.5 w-3.5 text-gold-600" />
            <span>{manualExplode === false ? "Explode Layers" : "Toggle Assemble"}</span>
          </button>
        </div>

        <div className="mt-12 grid items-center gap-12 lg:grid-cols-12">
          {/* Left: 3D Isometric Exploded Hardware Stack */}
          <div className="min-w-0 lg:col-span-6">
            <div className="relative mx-auto flex h-[430px] w-full max-w-md items-center justify-center overflow-hidden rounded-3xl bg-[#050D1A] p-6 shadow-2xl sm:h-[470px]">
              <div className="bg-arch-grid pointer-events-none absolute inset-0 rounded-3xl opacity-60" />
              <div className="pointer-events-none absolute h-64 w-64 rounded-full bg-gold-500/15 blur-[80px]" />

              <div
                className="relative flex h-64 w-56 items-center justify-center"
                style={{ perspective: "1400px", transformStyle: "preserve-3d" }}
              >
                {/* Layer 5: Titanium Chassis & USB-C Port */}
                <motion.button
                  type="button"
                  onClick={() => setActiveId("port")}
                  aria-label="Titanium Frame & USB-C"
                  style={{
                    y: prefersReduced || manualExplode !== null ? getStaticOffset(4) : layer5Y,
                    rotateX: 54,
                    rotateZ: -28,
                  }}
                  animate={
                    manualExplode !== null ? { y: getStaticOffset(4) } : undefined
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                  className={`absolute h-48 w-32 rounded-[22px] border-2 bg-gradient-to-br from-[#334155] via-[#1E293B] to-[#0F172A] shadow-2xl transition-colors ${
                    activeId === "port"
                      ? "border-gold-400 ring-4 ring-gold-500/30"
                      : "border-slate-500/60 hover:border-gold-400/70"
                  }`}
                >
                  <div className="mx-auto mt-40 h-2 w-8 rounded-full bg-gold-400/80" />
                </motion.button>

                {/* Layer 4: High-Cycle Lithium Battery */}
                <motion.button
                  type="button"
                  onClick={() => setActiveId("battery")}
                  aria-label="High-Cycle Battery Cell"
                  style={{
                    y: prefersReduced || manualExplode !== null ? getStaticOffset(3) : layer4Y,
                    rotateX: 54,
                    rotateZ: -28,
                  }}
                  animate={
                    manualExplode !== null ? { y: getStaticOffset(3) } : undefined
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                  className={`absolute h-32 w-20 translate-x-3 translate-y-2 rounded-xl border-2 bg-gradient-to-br from-[#1E293B] to-[#090D16] p-2 shadow-xl transition-colors ${
                    activeId === "battery"
                      ? "border-gold-400 ring-4 ring-gold-500/30"
                      : "border-slate-600/70 hover:border-gold-400/70"
                  }`}
                >
                  <div className="h-full w-full rounded-lg border border-gold-500/30 bg-black/40 p-1.5 text-left">
                    <div className="h-1.5 w-6 rounded-full bg-gold-400/80" />
                    <div className="mt-2 h-1 w-10 rounded-full bg-white/20" />
                  </div>
                </motion.button>

                {/* Layer 3: Logic Board & Shielded IC */}
                <motion.button
                  type="button"
                  onClick={() => setActiveId("board")}
                  aria-label="Logic Board & Power IC"
                  style={{
                    y: prefersReduced || manualExplode !== null ? getStaticOffset(2) : layer3Y,
                    rotateX: 54,
                    rotateZ: -28,
                  }}
                  animate={
                    manualExplode !== null ? { y: getStaticOffset(2) } : undefined
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                  className={`absolute h-36 w-14 -translate-x-7 rounded-lg border-2 bg-gradient-to-b from-[#0F2A52] to-[#071426] p-1.5 shadow-xl transition-colors ${
                    activeId === "board"
                      ? "border-gold-400 ring-4 ring-gold-500/30"
                      : "border-royal-500/50 hover:border-gold-400/70"
                  }`}
                >
                  <div className="mx-auto mt-2 h-6 w-6 rounded border border-gold-400/60 bg-gold-500/20" />
                  <div className="mx-auto mt-3 h-8 w-8 rounded border border-white/20 bg-slate-900/90" />
                </motion.button>

                {/* Layer 2: Pro Camera Array */}
                <motion.button
                  type="button"
                  onClick={() => setActiveId("camera")}
                  aria-label="Pro Camera Array"
                  style={{
                    y: prefersReduced || manualExplode !== null ? getStaticOffset(1) : layer2Y,
                    rotateX: 54,
                    rotateZ: -28,
                  }}
                  animate={
                    manualExplode !== null ? { y: getStaticOffset(1) } : undefined
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                  className={`absolute h-16 w-16 -translate-x-6 -translate-y-12 rounded-2xl border-2 bg-gradient-to-br from-[#1E293B] to-[#050D1A] p-2 shadow-xl transition-colors ${
                    activeId === "camera"
                      ? "border-gold-400 ring-4 ring-gold-500/30"
                      : "border-slate-500/70 hover:border-gold-400/70"
                  }`}
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    <span className="h-5 w-5 rounded-full border border-gold-400/80 bg-[#0A192F]" />
                    <span className="h-5 w-5 rounded-full border border-gold-400/80 bg-[#0A192F]" />
                    <span className="h-5 w-5 rounded-full border border-gold-400/80 bg-[#0A192F]" />
                  </div>
                </motion.button>

                {/* Layer 1: OLED Display Assembly */}
                <motion.button
                  type="button"
                  onClick={() => setActiveId("screen")}
                  aria-label="OLED Display Assembly"
                  style={{
                    y: prefersReduced || manualExplode !== null ? getStaticOffset(0) : layer1Y,
                    rotateX: 54,
                    rotateZ: -28,
                  }}
                  animate={
                    manualExplode !== null ? { y: getStaticOffset(0) } : undefined
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24 }}
                  className={`absolute h-48 w-32 rounded-[22px] border-2 bg-gradient-to-br from-[#1E4E9A]/90 via-[#0B1F3A]/95 to-[#050D1A]/95 p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-sm transition-colors ${
                    activeId === "screen"
                      ? "border-gold-400 ring-4 ring-gold-500/35"
                      : "border-white/30 hover:border-gold-400/80"
                  }`}
                >
                  <div className="mx-auto h-2 w-10 rounded-full bg-black/90" />
                  <div className="mt-6 h-24 rounded-xl bg-gradient-to-tr from-white/5 via-gold-400/10 to-white/20" />
                </motion.button>
              </div>

              <span className="absolute bottom-4 left-4 right-4 text-center text-[11px] font-medium text-slate-400">
                Click any hardware layer to inspect repair details
              </span>
            </div>
          </div>

          {/* Right: Component Selector & Spec Card */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <div className="flex flex-wrap gap-2">
              {COMPONENTS.map((comp) => {
                const active = comp.id === activeId;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setActiveId(comp.id)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-navy-900 text-gold-400 shadow-md"
                        : "border border-slate-200 bg-ivory text-navy-900 hover:border-gold-500"
                    }`}
                  >
                    {comp.label}
                  </button>
                );
              })}
            </div>

            <motion.div
              key={activePart.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-3xl border border-slate-200 bg-ivory p-7 shadow-card sm:p-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
                  <ActiveIcon className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-900">
                  {activePart.tag}
                </span>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold text-navy-900">
                {activePart.label}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                {activePart.summary}
              </p>

              <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-navy-900">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 shadow-sm">
                  <Clock className="h-3.5 w-3.5 text-gold-600" />
                  {activePart.duration}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                  {activePart.warranty}
                </span>
              </div>

              <div className="mt-7">
                <Link
                  href={activePart.href}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-royal-700"
                >
                  <span>Explore {activePart.label}</span>
                  <ArrowRight className="h-4 w-4 text-gold-400" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
