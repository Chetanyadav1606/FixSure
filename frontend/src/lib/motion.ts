"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { SiteConfig } from "@/lib/types";

export type AnimationMode = "cinematic" | "balanced" | "essential";

const MOTION_PREF_KEY = "fixsure_motion_pref";

export function useAnimationMode(siteConfig?: SiteConfig | null): {
  mode: AnimationMode;
  userDisabled: boolean;
  toggleUserMotion: () => void;
} {
  const prefersReduced = useReducedMotion();
  const [userDisabled, setUserDisabled] = useState(false);
  const [isMobileOrLowPower, setIsMobileOrLowPower] = useState(false);
  const [saveData, setSaveData] = useState(false);

  useEffect(() => {
    try {
      setUserDisabled(localStorage.getItem(MOTION_PREF_KEY) === "essential");
    } catch {
      // ignore storage access issues
    }

    const checkCapabilities = () => {
      const mobile = window.innerWidth < 768;
      const nav = navigator as Navigator & {
        connection?: { saveData?: boolean };
        deviceMemory?: number;
      };
      const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
      setSaveData(Boolean(nav.connection?.saveData));
      setIsMobileOrLowPower(mobile || lowMem);
    };

    checkCapabilities();
    window.addEventListener("resize", checkCapabilities, { passive: true });
    return () => window.removeEventListener("resize", checkCapabilities);
  }, []);

  const toggleUserMotion = () => {
    setUserDisabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MOTION_PREF_KEY, next ? "essential" : "auto");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const wx = siteConfig?.website_experience;
  if (
    prefersReduced ||
    saveData ||
    userDisabled ||
    wx?.emergency_disable_all ||
    wx?.animations_enabled === false
  ) {
    return { mode: "essential", userDisabled, toggleUserMotion };
  }

  if (isMobileOrLowPower || wx?.animation_intensity === "subtle") {
    return { mode: "balanced", userDisabled, toggleUserMotion };
  }

  return { mode: "cinematic", userDisabled, toggleUserMotion };
}
