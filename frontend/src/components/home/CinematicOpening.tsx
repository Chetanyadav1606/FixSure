"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";

const SESSION_KEY = "fixsure_intro_seen_v1";

export function CinematicOpening() {
  const { siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const wx = siteConfig?.website_experience;

  const [visible, setVisible] = useState(false);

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
    const rawDuration = Number(wx?.intro_duration_ms || 2400);
    const safeDuration = mode === "balanced" ? Math.min(rawDuration, 1800) : Math.max(1800, Math.min(3200, rawDuration));

    const timer = window.setTimeout(dismiss, safeDuration);
    return () => window.clearTimeout(timer);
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
          aria-label="FixSure opening sequence"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-[#080F1C] px-6 text-white"
        >
          {/* Stage 1: Awakening Metallic Gold Light Sweep */}
          <motion.div
            aria-hidden="true"
            initial={{ x: "-110%", opacity: 0 }}
            animate={{ x: "110%", opacity: [0, 0.85, 0] }}
            transition={{ duration: 1.15, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#C59B43]/25 to-transparent"
          />

          {/* Stage 2: Precision Hardware Assembly Converging */}
          <div className="relative flex flex-col items-center">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="relative mb-6 flex h-36 w-24 items-center justify-center rounded-[22px] border border-[#C59B43]/50 bg-[#0B1F3A] shadow-[0_0_50px_rgba(197,155,67,0.18)]"
            >
              {/* Display layer */}
              <motion.div
                initial={{ y: -26, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.15 }}
                className="absolute inset-1.5 rounded-[16px] border border-white/15 bg-gradient-to-b from-[#163E7A]/60 to-[#080F1C]"
              />
              {/* Battery / Core */}
              <motion.div
                initial={{ x: 24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.25 }}
                className="relative z-10 h-14 w-9 rounded-md border border-[#C59B43]/40 bg-[#080F1C]/80"
              />
              {/* Camera Module */}
              <motion.div
                initial={{ x: -20, y: -16, opacity: 0 }}
                animate={{ x: 0, y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="absolute left-3 top-3 h-5 w-5 rounded-md border border-[#C59B43]/60 bg-[#080F1C]"
              />
            </motion.div>

            {/* Stage 3: Official FixSure Logo & Tagline Reveal */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.55 }}
              className="flex flex-col items-center text-center"
            >
              <img
                src="/brand/fixsure-logo-inverse.png"
                alt="FixSure"
                className="h-11 w-auto object-contain sm:h-12"
              />
              <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.32em] text-[#C59B43]">
                YOUR RELIABLE FIX
              </p>
            </motion.div>
          </div>

          {/* Accessible Skip Intro Control */}
          <button
            type="button"
            onClick={dismiss}
            className="mt-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#C59B43] hover:text-[#C59B43] focus:outline-none focus:ring-2 focus:ring-[#C59B43]"
          >
            <span>Skip Intro</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
