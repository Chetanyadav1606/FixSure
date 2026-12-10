"use client";

import React from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";

export function GoldenCircuitProgress() {
  const { siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const { scrollYProgress } = useScroll();
  const scaleY = useTransform(scrollYProgress, [0, 1], [0.02, 1]);

  if (mode === "essential") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-3 top-1/2 z-30 hidden h-52 w-3 -translate-y-1/2 flex-col items-center justify-between lg:flex"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#C59B43]/70" />
      <div className="relative my-1.5 h-full w-0.5 overflow-hidden rounded-full bg-slate-400/25">
        <motion.div
          style={{ scaleY, transformOrigin: "top" }}
          className="h-full w-full bg-gradient-to-b from-[#C59B43] via-[#FDE68A] to-[#C59B43]"
        />
      </div>
      <span className="h-1.5 w-1.5 rounded-full border border-[#C59B43]/70 bg-[#080F1C]" />
    </div>
  );
}
