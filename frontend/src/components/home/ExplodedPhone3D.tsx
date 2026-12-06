"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, RotateCcw } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import type { DeviceIssuePrice, DeviceModel } from "@/lib/types";

interface HardwarePart {
  id: string;
  label: string;
  layerTag: string;
  issueHint: string;
  summary: string;
  yOffsetExploded: number;
  accent: string;
}

const HARDWARE_PARTS: HardwarePart[] = [
  {
    id: "front-glass",
    label: "Front Display Assembly",
    layerTag: "Layer 01",
    issueHint: "screen",
    summary: "Tempered cover glass, oleophobic coating, and multi-touch digitizer calibrated to factory brightness.",
    yOffsetExploded: -112,
    accent: "#C59B43",
  },
  {
    id: "oled-panel",
    label: "OLED Panel",
    layerTag: "Layer 02",
    issueHint: "display",
    summary: "High-contrast flexible OLED matrix with color-accuracy verification and sensor alignment.",
    yOffsetExploded: -80,
    accent: "#94A3B8",
  },
  {
    id: "camera-module",
    label: "Rear Camera Module",
    layerTag: "Layer 03",
    issueHint: "camera",
    summary: "Optical sensor array and sapphire lens assembly inspected for focus stability and dust-free sealing.",
    yOffsetExploded: -48,
    accent: "#C59B43",
  },
  {
    id: "motherboard",
    label: "Motherboard",
    layerTag: "Layer 04",
    issueHint: "motherboard",
    summary: "Multi-layer logic board, power management ICs, and RF shielding serviced under ESD-safe conditions.",
    yOffsetExploded: -16,
    accent: "#64748B",
  },
  {
    id: "battery",
    label: "Battery",
    layerTag: "Layer 05",
    issueHint: "battery",
    summary: "High-cycle lithium-ion cell with fresh factory adhesive strips and thermal sensor validation.",
    yOffsetExploded: 16,
    accent: "#C59B43",
  },
  {
    id: "charging-port",
    label: "Charging Port",
    layerTag: "Layer 06",
    issueHint: "charging",
    summary: "Precision USB-C / Lightning connector flex assembly tested for fast-charge negotiation and data sync.",
    yOffsetExploded: 48,
    accent: "#94A3B8",
  },
  {
    id: "speaker",
    label: "Speaker Assembly",
    layerTag: "Layer 07",
    issueHint: "speaker",
    summary: "Acoustic chamber and mesh grille cleared or replaced for crisp call clarity and stereo output.",
    yOffsetExploded: 80,
    accent: "#64748B",
  },
  {
    id: "rear-housing",
    label: "Rear Housing",
    layerTag: "Layer 08",
    issueHint: "back",
    summary: "Brushed graphite metallic chassis and rear glass shell providing structural rigidity.",
    yOffsetExploded: 112,
    accent: "#94A3B8",
  },
];

export function ExplodedPhone3D() {
  const [selectedId, setSelectedId] = useState<string>("front-glass");
  const [exploded, setExploded] = useState(true);
  const [popularModels, setPopularModels] = useState<DeviceModel[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [modelPrices, setModelPrices] = useState<DeviceIssuePrice[]>([]);

  useEffect(() => {
    apiFetch<DeviceModel[]>("/catalog/models?popular_only=true&limit=12")
      .then((list) => setPopularModels(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedSlug) {
      setModelPrices([]);
      return;
    }
    apiFetch<{ issues: DeviceIssuePrice[] }>(`/catalog/models/${selectedSlug}`)
      .then((res) => setModelPrices(res.issues || []))
      .catch(() => setModelPrices([]));
  }, [selectedSlug]);

  const activePart = HARDWARE_PARTS.find((p) => p.id === selectedId) || HARDWARE_PARTS[0];
  const matchedIssue = modelPrices.find((i) =>
    `${i.issue_name} ${i.issue_slug}`.toLowerCase().includes(activePart.issueHint)
  );

  return (
    <section className="border-y border-slate-200/70 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C59B43]">
              Interactive Hardware Explorer
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              Precision Architecture, Inside &amp; Out
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Inspect internal smartphone assemblies and select a device model to view real FixSure catalog repair pricing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExploded((v) => !v)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-300 bg-[#F9F8F6] px-4 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#C59B43]"
            >
              {exploded ? <RotateCcw className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5" />}
              <span>{exploded ? "Assemble Device" : "Explode Layers"}</span>
            </button>
          </div>
        </div>

        <div className="mt-10 grid items-center gap-8 lg:grid-cols-12">
          {/* Interactive Layered Precision Chassis */}
          <div className="lg:col-span-6">
            <div className="relative flex min-h-[380px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-[#080F1C] p-6 shadow-xl">
              <div className="w-full max-w-xs space-y-1.5">
                {HARDWARE_PARTS.map((part) => {
                  const isSelected = part.id === selectedId;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => setSelectedId(part.id)}
                      onMouseEnter={() => setSelectedId(part.id)}
                      aria-pressed={isSelected}
                      style={{
                        transform: exploded ? `translateY(${part.yOffsetExploded * 0.08}px)` : "translateY(0px)",
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left transition duration-300 focus:outline-none focus:ring-2 focus:ring-[#C59B43] ${
                        isSelected
                          ? "border-[#C59B43] bg-[#0B1F3A] text-white shadow-[0_0_20px_rgba(197,155,67,0.22)]"
                          : "border-white/10 bg-[#111D30]/80 text-slate-300 hover:border-white/30"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: isSelected ? "#C59B43" : part.accent }}
                        />
                        <span className="text-xs font-semibold">{part.label}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{part.layerTag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Component Inspector + Live Catalog Pricing */}
          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-3xl border border-slate-200 bg-[#F9F8F6] p-6 sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C59B43]">
                {activePart.layerTag} · Hardware Module
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">
                {activePart.label}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {activePart.summary}
              </p>

              <div className="mt-6 border-t border-slate-200 pt-5">
                <label className="mb-1.5 block text-xs font-semibold text-[#0B1F3A]">
                  Check Live Repair Price for a Specific Device
                </label>
                <select
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
                >
                  <option value="">Select a device model to view real catalog pricing...</option>
                  {popularModels.map((m) => (
                    <option key={m.id} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </select>

                {selectedSlug && (
                  <div className="mt-3 rounded-xl border border-[#C59B43]/30 bg-white p-3.5 text-xs">
                    {matchedIssue ? (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0B1F3A]">{matchedIssue.issue_name}</p>
                          <p className="text-slate-500">
                            Warranty: {matchedIssue.warranty_days} days · Est. {matchedIssue.estimated_duration_mins} mins
                          </p>
                        </div>
                        <span className="text-base font-extrabold text-[#0B1F3A]">
                          {formatINR(matchedIssue.sale_price_inr)}
                        </span>
                      </div>
                    ) : (
                      <p className="text-slate-500">
                        Select this model in the full booking flow to see all available repair services.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6">
                <Link
                  href={selectedSlug ? `/brand-issues/${selectedSlug}` : "/repair/mobile-repair"}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0B1F3A] px-6 text-xs font-bold text-[#C59B43] transition hover:bg-[#163E7A]"
                >
                  <span>{selectedSlug ? "Book This Device Repair" : "Explore All Repair Services"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
