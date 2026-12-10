"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, BatteryCharging, Camera, CheckCircle2, MonitorSmartphone, Plug, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";

interface RepairCategoryConfig {
  id: string;
  label: string;
  description: string;
  before_image_url: string;
  after_image_url: string;
  mobile_before_url?: string;
  mobile_after_url?: string;
  cta_href: string;
}

interface HotspotItem {
  id: string;
  label: string;
  issueHint: string;
  symptoms: string;
  xPct: number;
  yPct: number;
  icon: React.ComponentType<{ className?: string }>;
}

const HOTSPOTS: HotspotItem[] = [
  {
    id: "display",
    label: "Display Assembly",
    issueHint: "screen",
    symptoms: "Cracked glass, dead touch zones, green/pink lines, or black display.",
    xPct: 52,
    yPct: 44,
    icon: MonitorSmartphone,
  },
  {
    id: "camera",
    label: "Camera Module",
    issueHint: "camera",
    symptoms: "Cracked sapphire lens, blurry autofocus, or optical dust spots.",
    xPct: 38,
    yPct: 24,
    icon: Camera,
  },
  {
    id: "battery",
    label: "Battery Cell",
    issueHint: "battery",
    symptoms: "Rapid drain, sudden shutdowns, thermal warmth, or battery swelling.",
    xPct: 50,
    yPct: 62,
    icon: BatteryCharging,
  },
  {
    id: "charging",
    label: "Charging Port",
    issueHint: "charging",
    symptoms: "Loose cable fit, slow charging, or intermittent data connection.",
    xPct: 50,
    yPct: 86,
    icon: Plug,
  },
];

const DEFAULT_CATEGORIES: RepairCategoryConfig[] = [
  {
    id: "screen-repair",
    label: "Screen Repair",
    description: "Fractured front glass assembly compared against calibrated OLED restoration.",
    before_image_url: "/devices/phone-damaged.webp",
    after_image_url: "/devices/phone-restored.webp",
    mobile_before_url: "/devices/phone-damaged.webp",
    mobile_after_url: "/devices/phone-restored.webp",
    cta_href: "/screen-replacement",
  },
];

export function BeforeAfterSlider() {
  const { siteConfig } = useFixSure();
  const cfg = siteConfig?.interactive_repair;

  const categories = useMemo(() => {
    const list = cfg?.categories?.filter((c) => c.before_image_url && c.after_image_url);
    return list && list.length > 0 ? list : DEFAULT_CATEGORIES;
  }, [cfg]);

  const [activeCatId, setActiveCatId] = useState<string>(categories[0].id);
  const [committedPos, setCommittedPos] = useState<number>(cfg?.default_position ?? 50);
  const [isRestoring, setIsRestoring] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string>("display");
  const [catalogIssues, setCatalogIssues] = useState<Array<{ name: string; slug: string; description?: string; warranty_days: number }>>([]);
  const [imagesReady, setImagesReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<number>(cfg?.default_position ?? 50);
  const rectRef = useRef<DOMRect | null>(null);
  const isDraggingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const restoreRafRef = useRef<number | null>(null);

  const activeCategory = categories.find((c) => c.id === activeCatId) || categories[0];
  const activeHotspot = HOTSPOTS.find((h) => h.id === activeHotspotId) || HOTSPOTS[0];

  // Fetch real issue metadata once for hotspots (never invent prices)
  useEffect(() => {
    apiFetch<Array<{ name: string; slug: string; description?: string; warranty_days: number }>>("/catalog/issues")
      .then(setCatalogIssues)
      .catch(() => {});
  }, []);

  // Preload & decode active comparison images to prevent drag flicker
  useEffect(() => {
    let cancelled = false;
    setImagesReady(false);
    const urls = [activeCategory.before_image_url, activeCategory.after_image_url];
    Promise.all(
      urls.map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      })
    ).then(() => {
      if (!cancelled) setImagesReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [activeCategory]);

  // Apply CSS variable directly without triggering React re-renders
  const applyVisualPosition = useCallback((pct: number) => {
    const clamped = Math.min(94, Math.max(6, pct));
    posRef.current = clamped;
    const el = containerRef.current;
    if (el) {
      el.style.setProperty("--slider-pos", `${clamped}%`);
      const width = rectRef.current?.width || el.clientWidth;
      el.style.setProperty("--slider-px", `${(clamped / 100) * width}px`);
    }
  }, []);

  // Cache container dimensions via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncRect = () => {
      rectRef.current = el.getBoundingClientRect();
      applyVisualPosition(posRef.current);
    };
    syncRect();
    const ro = new ResizeObserver(syncRect);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyVisualPosition]);

  // Cancel any running animations on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (restoreRafRef.current) cancelAnimationFrame(restoreRafRef.current);
    };
  }, []);

  const cancelRestoreAnimation = () => {
    if (restoreRafRef.current) {
      cancelAnimationFrame(restoreRafRef.current);
      restoreRafRef.current = null;
      setIsRestoring(false);
    }
  };

  const scheduleFromClientX = (clientX: number) => {
    const rect = rectRef.current || containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    rectRef.current = rect;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      applyVisualPosition(pct);
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow interactive hotspot buttons inside the container to handle clicks directly
    if ((e.target as HTMLElement).closest("[data-hotspot]")) return;
    cancelRestoreAnimation();
    const el = containerRef.current;
    if (!el) return;
    rectRef.current = el.getBoundingClientRect();
    isDraggingRef.current = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    scheduleFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    scheduleFromClientX(e.clientX);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      containerRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setCommittedPos(Math.round(posRef.current));
  };

  const jumpTo = (targetPct: number) => {
    cancelRestoreAnimation();
    applyVisualPosition(targetPct);
    setCommittedPos(Math.round(targetPct));
  };

  const runRestoreSequence = () => {
    cancelRestoreAnimation();
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      jumpTo(92);
      return;
    }
    setIsRestoring(true);
    applyVisualPosition(8);
    const start = performance.now();
    const duration = 1250;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Cubic ease-in-out
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const val = 8 + (92 - 8) * eased;
      applyVisualPosition(val);
      if (t < 1) {
        restoreRafRef.current = requestAnimationFrame(tick);
      } else {
        setIsRestoring(false);
        setCommittedPos(92);
      }
    };
    restoreRafRef.current = requestAnimationFrame(tick);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let next = posRef.current;
    if (e.key === "ArrowLeft") next -= 5;
    else if (e.key === "ArrowRight") next += 5;
    else if (e.key === "Home") next = 6;
    else if (e.key === "End") next = 94;
    else return;
    e.preventDefault();
    jumpTo(next);
  };

  if (cfg?.enabled === false) return null;

  const matchedCatalogIssue = catalogIssues.find((i) =>
    `${i.name} ${i.slug}`.toLowerCase().includes(activeHotspot.issueHint)
  );

  return (
    <section className="bg-[#080F1C] py-14 text-white lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        {/* Copy & Controls Column */}
        <div className="min-w-0 lg:col-span-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C59B43]">
            {cfg?.eyebrow || "THE FIXSURE TRANSFORMATION"}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {cfg?.heading || "From Broken to Brilliant."}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {cfg?.description || "Experience the difference precision makes."}
          </p>

          {/* Repair Category Segmented Tabs */}
          {categories.length > 1 && (
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCatId(cat.id);
                    jumpTo(50);
                  }}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    cat.id === activeCategory.id
                      ? "bg-[#C59B43] text-[#080F1C]"
                      : "border border-white/15 bg-white/5 text-slate-300 hover:border-[#C59B43]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}

          {/* Mode Controls + Restore Device */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/15 bg-[#0B1F3A] p-1 text-xs">
              <button
                type="button"
                onClick={() => jumpTo(92)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  committedPos >= 80 ? "bg-[#C59B43] text-[#080F1C]" : "text-slate-300 hover:text-white"
                }`}
              >
                Before
              </button>
              <button
                type="button"
                onClick={() => jumpTo(50)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  committedPos > 20 && committedPos < 80 ? "bg-[#C59B43] text-[#080F1C]" : "text-slate-300 hover:text-white"
                }`}
              >
                Compare
              </button>
              <button
                type="button"
                onClick={() => jumpTo(8)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition ${
                  committedPos <= 20 ? "bg-[#C59B43] text-[#080F1C]" : "text-slate-300 hover:text-white"
                }`}
              >
                After
              </button>
            </div>

            {cfg?.show_restore_button !== false && (
              <button
                type="button"
                onClick={runRestoreSequence}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#C59B43]/60 bg-[#C59B43]/15 px-4 text-xs font-bold text-[#C59B43] transition hover:bg-[#C59B43] hover:text-[#080F1C]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isRestoring ? "Restoring..." : "Restore Device"}</span>
              </button>
            )}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C59B43]" />
              <span>{activeCategory.description}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C59B43]" />
              <span>Tested for display clarity, touch response &amp; perimeter sealing</span>
            </div>
          </div>

          <div className="mt-7">
            <Link
              href={activeCategory.cta_href || cfg?.cta_href || "/screen-replacement"}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C59B43] px-6 text-sm font-bold text-[#080F1C] transition hover:bg-[#d8af57]"
            >
              <span>{cfg?.cta_text || "Check Screen Replacement Price"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* High-Performance GPU-Composited Comparison Stage */}
        <div className="min-w-0 lg:col-span-7">
          <div
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            style={
              {
                "--slider-pos": `${committedPos}%`,
                "--slider-px": "50%",
                touchAction: "pan-y",
              } as React.CSSProperties
            }
            className="relative mx-auto aspect-[4/3] w-full max-w-2xl cursor-ew-resize select-none overflow-hidden rounded-3xl border border-white/10 bg-[#050D1A] shadow-2xl"
          >
            {/* AFTER Layer */}
            <img
              src={activeCategory.after_image_url}
              alt="Restored smartphone display demonstration"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full border border-[#C59B43]/50 bg-[#080F1C]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#C59B43]">
              After · Restored
            </span>

            {/* BEFORE Layer (GPU clip-path driven by CSS var --slider-pos) */}
            <div
              style={{ clipPath: "inset(0 calc(100% - var(--slider-pos, 50%)) 0 0)" }}
              className="pointer-events-none absolute inset-0 will-change-[clip-path]"
            >
              <img
                src={activeCategory.before_image_url}
                alt="Damaged smartphone display demonstration"
                draggable={false}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full border border-red-400/50 bg-[#080F1C]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-red-300">
                Before · Damaged
              </span>
            </div>

            {/* Interactive Hardware Hotspots */}
            {HOTSPOTS.map((hs) => {
              const selected = hs.id === activeHotspotId;
              return (
                <button
                  key={hs.id}
                  data-hotspot="true"
                  type="button"
                  onClick={() => setActiveHotspotId(hs.id)}
                  aria-label={`Inspect ${hs.label}`}
                  style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                  className={`absolute z-20 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition focus:outline-none focus:ring-2 focus:ring-[#C59B43] ${
                    selected
                      ? "border-[#080F1C] bg-[#C59B43] text-[#080F1C] scale-110 shadow-lg"
                      : "border-[#C59B43]/70 bg-[#080F1C]/85 text-[#C59B43] hover:scale-105"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-current" />
                </button>
              );
            })}

            {/* GPU-Composited Divider & 48px Touch Handle */}
            <div
              style={{ transform: "translate3d(var(--slider-px, 240px), 0, 0)" }}
              className="pointer-events-none absolute bottom-0 left-0 top-0 z-20 w-0.5 -ml-[1px] bg-[#C59B43] will-change-transform"
            >
              <div
                role="slider"
                tabIndex={0}
                onKeyDown={handleKeyDown}
                aria-label="Compare damaged before and restored after smartphone repair"
                aria-valuemin={6}
                aria-valuemax={94}
                aria-valuenow={committedPos}
                aria-valuetext={`${committedPos}% damaged view`}
                style={{ touchAction: "none" }}
                className="pointer-events-auto absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#C59B43] bg-[#080F1C] text-[#C59B43] shadow-xl focus:outline-none focus:ring-2 focus:ring-white"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </div>
            </div>

            {!imagesReady && (
              <div className="pointer-events-none absolute inset-0 bg-[#080F1C]/40" />
            )}
          </div>

          {/* Compact Mobile-Friendly Hotspot Inspector */}
          <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0B1F3A]/90 px-4 py-3 text-xs">
            <div className="min-w-0 flex-1">
              <p className="font-bold text-[#C59B43]">
                {matchedCatalogIssue?.name || activeHotspot.label}
                {matchedCatalogIssue ? ` · ${matchedCatalogIssue.warranty_days}-day warranty` : ""}
              </p>
              <p className="mt-0.5 text-slate-300">{activeHotspot.symptoms}</p>
            </div>
            <Link
              href="/repair/mobile-repair"
              className="shrink-0 rounded-full border border-[#C59B43]/50 px-3.5 py-1.5 font-semibold text-[#C59B43] transition hover:bg-[#C59B43] hover:text-[#080F1C]"
            >
              View Repair
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
