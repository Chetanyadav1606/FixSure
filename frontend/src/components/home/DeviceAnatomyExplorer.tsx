"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BatteryCharging,
  Camera,
  Clock,
  Cpu,
  MonitorSmartphone,
  Plug,
  ShieldCheck,
} from "lucide-react";

const ANATOMY_PARTS = [
  {
    id: "screen",
    label: "OLED Display Assembly",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary: "Complete front glass & OLED panel replacement with brightness, True Tone, and multi-touch calibration.",
    href: "/screen-replacement",
    icon: MonitorSmartphone,
    coords: { top: "24%", left: "50%" },
  },
  {
    id: "camera",
    label: "Pro Camera & Sapphire Lens",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary: "Resolves cracked lens glass, optical focus jitter, or dust spots inside the primary camera array.",
    href: "/repair/mobile-repair",
    icon: Camera,
    coords: { top: "14%", left: "34%" },
  },
  {
    id: "battery",
    label: "High-Cycle Battery Cell",
    duration: "~40 mins",
    warranty: "90-day warranty",
    summary: "Restores peak battery health and eliminates sudden shutdowns with fresh thermal adhesive sealing.",
    href: "/repair/mobile-repair",
    icon: BatteryCharging,
    coords: { top: "52%", left: "54%" },
  },
  {
    id: "board",
    label: "Logic Board & Power IC",
    duration: "Pick & Drop Lab",
    warranty: "90-day warranty",
    summary: "Microscope-assisted IC diagnostics, ultrasonic water-damage cleaning, and precision micro-soldering.",
    href: "/repair/mobile-repair",
    icon: Cpu,
    coords: { top: "40%", left: "35%" },
  },
  {
    id: "port",
    label: "USB-C / Lightning Flex",
    duration: "~45 mins",
    warranty: "90-day warranty",
    summary: "Fixes loose cable connections, intermittent fast-charging, or non-responsive data/charging ports.",
    href: "/repair/mobile-repair",
    icon: Plug,
    coords: { top: "84%", left: "50%" },
  },
];

export function DeviceAnatomyExplorer() {
  const [activeId, setActiveId] = useState<string>("screen");
  const activePart = ANATOMY_PARTS.find((p) => p.id === activeId) || ANATOMY_PARTS[0];
  const ActiveIcon = activePart.icon;

  return (
    <section className="border-y border-slate-200/70 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
            Interactive Hardware Anatomy
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            Explore Every Component We Service
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
            Select any hardware module on the schematic to inspect repair scope, turnaround time, and warranty coverage.
          </p>
        </div>

        <div className="mt-10 grid items-center gap-10 lg:grid-cols-12">
          {/* Interactive Schematic Stage */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto flex h-[410px] w-full max-w-[320px] items-center justify-center rounded-3xl bg-navy-900 p-6 shadow-2xl">
              {/* Exploded Smartphone Wireframe */}
              <svg viewBox="0 0 220 380" className="h-full w-auto" fill="none">
                <rect x="24" y="16" width="172" height="348" rx="30" stroke="#334155" strokeWidth="2" fill="#071426" />
                <rect x="34" y="28" width="152" height="324" rx="22" stroke="#1E4E9A" strokeWidth="1.5" fill="#0B1F3A" />
                {/* Camera Island */}
                <rect
                  x="44"
                  y="38"
                  width="54"
                  height="54"
                  rx="14"
                  fill={activeId === "camera" ? "rgba(197,155,67,0.28)" : "#122C50"}
                  stroke={activeId === "camera" ? "#C59B43" : "#334155"}
                  strokeWidth="2"
                />
                {/* Logic Board */}
                <rect
                  x="48"
                  y="110"
                  width="44"
                  height="110"
                  rx="8"
                  fill={activeId === "board" ? "rgba(197,155,67,0.28)" : "#122C50"}
                  stroke={activeId === "board" ? "#C59B43" : "#334155"}
                  strokeWidth="2"
                />
                {/* Battery Cell */}
                <rect
                  x="102"
                  y="118"
                  width="68"
                  height="154"
                  rx="10"
                  fill={activeId === "battery" ? "rgba(197,155,67,0.28)" : "#122C50"}
                  stroke={activeId === "battery" ? "#C59B43" : "#334155"}
                  strokeWidth="2"
                />
                {/* Charging Port Flex */}
                <rect
                  x="86"
                  y="314"
                  width="48"
                  height="26"
                  rx="6"
                  fill={activeId === "port" ? "rgba(197,155,67,0.28)" : "#122C50"}
                  stroke={activeId === "port" ? "#C59B43" : "#334155"}
                  strokeWidth="2"
                />
              </svg>

              {/* Clickable Hotspots */}
              {ANATOMY_PARTS.map((part) => {
                const active = part.id === activeId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setActiveId(part.id)}
                    style={{ top: part.coords.top, left: part.coords.left }}
                    aria-label={part.label}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition ${
                      active
                        ? "h-8 w-8 border-2 border-white bg-gold-500 shadow-[0_0_20px_rgba(197,155,67,0.9)]"
                        : "h-6 w-6 border border-gold-400/70 bg-navy-950/90 hover:scale-110"
                    }`}
                  >
                    <span className="sr-only">{part.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Module Selector & Detail Panel */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              {ANATOMY_PARTS.map((part) => {
                const active = part.id === activeId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setActiveId(part.id)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-navy-900 text-gold-400 shadow-md"
                        : "border border-slate-200 bg-ivory text-navy-900 hover:border-gold-500"
                    }`}
                  >
                    {part.label}
                  </button>
                );
              })}
            </div>

            <motion.div
              key={activePart.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-3xl border border-slate-200 bg-ivory p-7 shadow-card sm:p-8"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
                <ActiveIcon className="h-6 w-6" />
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
                  <span>Select Your Device for This Repair</span>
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
