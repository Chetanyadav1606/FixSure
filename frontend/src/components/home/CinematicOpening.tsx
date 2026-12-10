"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, X } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";

const SESSION_KEY = "fixsure_intro_seen_v1";

export function CinematicOpening() {
  const { siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const wx = siteConfig?.website_experience;

  const [visible, setVisible] = useState(false);
  const [beat, setBeat] = useState<0 | 1 | 2>(0);

  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (mode === "essential") return;
    if (wx?.intro_enabled === false || wx?.intro_frequency === "off") return;

    try {
      if (wx?.intro_frequency !== "always" && sessionStorage.getItem(SESSION_KEY) === "1") {
        return;
      }
    } catch {
      // ignore
    }

    setVisible(true);
    setBeat(0);

    const t1 = window.setTimeout(() => setBeat(1), 520);
    const t2 = window.setTimeout(() => setBeat(2), 1180);

    const rawDuration = Number(wx?.intro_duration_ms || 2500);
    const safeDuration =
      mode === "balanced" ? Math.min(rawDuration, 2000) : Math.max(2100, Math.min(3200, rawDuration));

    const timer = window.setTimeout(dismiss, safeDuration);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(timer);
    };
  }, [mode, wx?.intro_enabled, wx?.intro_frequency, wx?.intro_duration_ms, dismiss]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, dismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="region"
          aria-label="FixSure doorstep repair intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.08 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#080F1C] px-6 text-white"
        >
          {/* High-Velocity Golden Circuit Pulse */}
          <motion.div
            aria-hidden="true"
            initial={{ x: "-120%", opacity: 0 }}
            animate={{ x: "120%", opacity: [0, 1, 0] }}
            transition={{ duration: 0.9, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#C59B43]/30 to-transparent"
          />

          {/* Doorstep Precision Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#C59B43]/40 bg-[#0B1F3A]/90 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[#C59B43]"
          >
            <MapPin className="h-3 w-3" />
            <span>Doorstep Repair · Precision Restored</span>
          </motion.div>

          {/* Photorealistic High-Speed Shatter -> Explode -> Rebirth Stage */}
          <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
            {/* Orbiting Telemetry Ring */}
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360 }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
              className="pointer-events-none absolute inset-2 rounded-full border border-dashed border-[#C59B43]/45"
            />

            {/* Damaged -> Exploded -> Restored */}
            <motion.img
              src="/devices/phone-damaged.webp"
              alt=""
              animate={{
                opacity: beat === 0 ? 1 : 0,
                scale: beat === 0 ? 1 : 0.88,
                rotateY: beat === 0 ? 0 : -18,
              }}
              transition={{ duration: 0.35 }}
              className="absolute h-full w-full object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_62%,transparent_98%)]"
            />
            <motion.img
              src="/devices/phone-exploded-studio.jpg"
              alt=""
              animate={{
                opacity: beat === 1 ? 1 : 0,
                scale: beat === 1 ? 1.12 : 0.9,
              }}
              transition={{ duration: 0.38 }}
              className="absolute h-full w-full object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_65%,transparent_98%)]"
            />
            <motion.img
              src="/devices/phone-restored.webp"
              alt=""
              animate={{
                opacity: beat === 2 ? 1 : 0,
                scale: beat === 2 ? 1.06 : 0.9,
              }}
              transition={{ duration: 0.38 }}
              className="absolute h-full w-full object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_62%,transparent_98%)]"
            />

            {/* Golden Laser Repair Sweep */}
            {beat >= 1 && (
              <motion.div
                aria-hidden="true"
                initial={{ top: "12%", opacity: 0 }}
                animate={{ top: ["12%", "88%"], opacity: [0, 1, 0] }}
                transition={{ duration: 0.85, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-x-8 z-20 h-1 bg-gradient-to-r from-transparent via-[#FDE68A] to-transparent shadow-[0_0_24px_rgba(197,155,67,0.95)]"
              />
            )}
          </div>

          {/* Official FixSure Logo (Tagline already included inside logo) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25 }}
            className="mt-3 flex flex-col items-center"
          >
            <img
              src="/brand/fixsure-logo-inverse.png"
              alt="FixSure — Your Reliable Fix"
              className="h-11 w-auto object-contain sm:h-12"
            />
          </motion.div>

          {/* Accessible Skip Intro Control */}
          <button
            type="button"
            onClick={dismiss}
            className="mt-7 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#C59B43] hover:text-[#C59B43] focus:outline-none focus:ring-2 focus:ring-[#C59B43]"
          >
            <span>Skip Intro</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
