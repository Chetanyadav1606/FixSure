"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Pause,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";
import type { DeviceModel } from "@/lib/types";

export function CinematicHero() {
  const router = useRouter();
  const { selectedCity, setCityModalOpen, siteConfig } = useFixSure();
  const { mode, userDisabled, toggleUserMotion } = useAnimationMode(siteConfig);
  const [heroQuery, setHeroQuery] = useState("");
  const [heroResults, setHeroResults] = useState<DeviceModel[]>([]);
  const [videoAvailable, setVideoAvailable] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // Desktop-only cursor-reactive 3D stage (MotionValue + Spring -> zero React rerenders)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (mode !== "cinematic") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const media = siteConfig?.homepage_media;
  const wx = siteConfig?.website_experience;
  const heroPoster = wx?.hero_poster_url || media?.hero_poster_url || "/media/fixsure-hero-poster.webp";
  const heroDesktopMp4 = wx?.hero_video_desktop_url || media?.hero_video_desktop_url || "";
  const heroMobileMp4 = wx?.hero_video_mobile_url || media?.hero_video_mobile_url || "";
  const heroWebm = media?.hero_video_webm_url || "";
  const hasRealHeroVideo = Boolean(
    (heroDesktopMp4 && !heroDesktopMp4.includes("fixsure-hero-cinematic-desktop.mp4")) ||
      (heroMobileMp4 && !heroMobileMp4.includes("fixsure-hero-cinematic-mobile.mp4")) ||
      (heroWebm && !heroWebm.includes("fixsure-hero-cinematic.webm"))
  );
  const saveData =
    typeof navigator !== "undefined" &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const animationsEnabled = mode !== "essential";
  const autoplayAllowed = media?.hero_autoplay !== false && animationsEnabled && !saveData && hasRealHeroVideo;

  useEffect(() => {
    const q = heroQuery.trim();
    if (q.length < 2) {
      setHeroResults([]);
      return;
    }
    const t = setTimeout(() => {
      apiFetch<DeviceModel[]>(`/catalog/search?q=${encodeURIComponent(q)}`)
        .then(setHeroResults)
        .catch(() => setHeroResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [heroQuery]);

  // Pause hero video automatically when scrolled out of viewport or tab is hidden
  useEffect(() => {
    const el = sectionRef.current;
    const vid = videoRef.current;
    if (!el || !vid || !autoplayAllowed) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!vid) return;
        if (entry.isIntersecting && isPlaying && !document.hidden) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      },
      { threshold: 0.2 }
    );
    const onVisibility = () => {
      if (document.hidden) vid.pause();
      else if (isPlaying) vid.play().catch(() => {});
    };
    obs.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [autoplayAllowed, isPlaying]);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const openBrandFilm = () => {
    const target = document.getElementById("brand-film");
    if (target) target.scrollIntoView({ behavior: "smooth" });
    window.dispatchEvent(new CustomEvent("fixsure:open-brand-film"));
  };

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden bg-[#080F1C] text-white"
    >
      {/* Subtle Engineering Grid & Studio Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(197,155,67,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(197,155,67,0.35) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-[420px] w-[420px] rounded-full bg-[#C59B43]/12 blur-[120px]"
      />
      {/* Right-aligned cinematic video backdrop when custom video is configured */}
      {videoAvailable && autoplayAllowed && (
        <div className="pointer-events-none absolute inset-0 lg:left-1/3" aria-hidden="true">
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroPoster}
            onError={() => setVideoAvailable(false)}
            className="h-full w-full object-cover object-center opacity-85"
          >
            <source src={heroMobileMp4} media="(max-width: 767px)" type="video/mp4" />
            <source src={heroWebm} type="video/webm" />
            <source src={heroDesktopMp4} type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#080F1C] via-[#080F1C]/85 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080F1C] via-transparent to-[#080F1C]/60" />
        </div>
      )}

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-24">
        {/* Left Editorial Column */}
        <motion.div
          initial={animationsEnabled ? { opacity: 0, y: 14 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="min-w-0 lg:col-span-7"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#C59B43]">
            {wx?.hero_eyebrow || "PRECISION. CONVENIENCE. CARE."}
          </p>

          <h1 className="mt-4 font-display text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
            {wx?.hero_headline_primary || "Life doesn't stop when your phone breaks."}
            <span className="mt-1 block text-[#C59B43]">
              {wx?.hero_headline_accent || "Neither do we."}
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {wx?.hero_description || "Professional device repairs, delivered directly to your doorstep."}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/repair/mobile-repair"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C59B43] px-6 text-sm font-bold text-[#080F1C] shadow-lg transition hover:bg-[#d8af57] active:scale-[0.98]"
            >
              <span>{wx?.hero_cta_text || "Book My Repair"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={openBrandFilm}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 text-sm font-semibold text-white transition hover:border-[#C59B43] hover:text-[#C59B43]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Watch How FixSure Works</span>
            </button>
          </div>

          {/* Quick Device Search + City Selector */}
          <div className="relative mt-7 max-w-xl">
            <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white p-2 shadow-2xl sm:flex-row sm:items-center sm:rounded-full">
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-ivory px-3.5 text-xs font-semibold text-navy-900 transition hover:bg-gold-100 sm:rounded-full"
              >
                <MapPin className="h-3.5 w-3.5 text-[#C59B43]" />
                <span>{selectedCity?.name || "Select City"}</span>
              </button>
              <div className="relative flex flex-1 items-center">
                <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search iPhone 15, Galaxy S24, MacBook..."
                  aria-label="Search your device model"
                  className="h-10 w-full bg-transparent px-2.5 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <Link
                href={heroResults[0] ? `/brand-issues/${heroResults[0].slug}` : "/repair/mobile-repair"}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] px-5 text-xs font-bold text-white transition hover:bg-[#163E7A] sm:rounded-full"
              >
                Check Price
              </Link>
            </div>

            {heroResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-navy-900 shadow-2xl">
                {heroResults.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setHeroQuery("");
                      setHeroResults([]);
                      router.push(`/brand-issues/${item.slug}`);
                    }}
                    className="flex w-full items-center justify-between border-b border-slate-100 px-4 py-2.5 text-left text-sm transition last:border-0 hover:bg-ivory"
                  >
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-xs font-medium text-[#C59B43]">{item.brand_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Restrained Policy-Based Trust Indicators */}
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
            {[
              "Doorstep Service",
              "Transparent Pricing",
              "Repair Warranty",
              "Pay After Service",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#C59B43]" />
                {item}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Right Living 3D-Perspective Product Stage + Controls */}
        <div className="relative flex min-h-[260px] flex-col items-center justify-center lg:col-span-5 lg:min-h-[400px]">
          <motion.div
            style={
              mode === "cinematic"
                ? { rotateX, rotateY, transformPerspective: 1100 }
                : undefined
            }
            animate={
              animationsEnabled
                ? { y: [0, -8, 0] }
                : undefined
            }
            transition={
              animationsEnabled
                ? { duration: 5.5, repeat: Infinity, ease: "easeInOut" }
                : undefined
            }
            className="relative flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80 lg:h-[360px] lg:w-[360px]"
          >
            <img
              src="/devices/phone-restored.webp"
              alt="Restored flagship smartphone"
              className="h-full w-full object-contain mix-blend-lighten drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)] [mask-image:radial-gradient(closest-side,black_55%,transparent_98%)]"
            />
          </motion.div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 self-end">
            <button
              type="button"
              onClick={toggleUserMotion}
              aria-pressed={userDisabled}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#080F1C]/80 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-[#C59B43] hover:text-white"
            >
              <Sparkles className="h-3 w-3 text-[#C59B43]" />
              <span>{userDisabled ? "Motion: Essential" : `Motion: ${mode === "cinematic" ? "Cinematic" : "Balanced"}`}</span>
            </button>

            {videoAvailable && autoplayAllowed && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause background hero video" : "Play background hero video"}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#080F1C]/80 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur transition hover:border-[#C59B43]"
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isPlaying ? "Pause Video" : "Play Video"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
