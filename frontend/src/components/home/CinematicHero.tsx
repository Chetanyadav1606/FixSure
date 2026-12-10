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
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";
import { HeroKineticFX } from "@/components/home/HeroKineticFX";
import type { DeviceModel } from "@/lib/types";

type HeroScene = "damaged" | "exploded" | "restored";

export function CinematicHero() {
  const router = useRouter();
  const { selectedCity, setCityModalOpen, siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const [heroQuery, setHeroQuery] = useState("");
  const [heroResults, setHeroResults] = useState<DeviceModel[]>([]);
  const [videoAvailable, setVideoAvailable] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [scene, setScene] = useState<HeroScene>("restored");
  const [burstKey, setBurstKey] = useState(0);
  const [inView, setInView] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // Desktop-only cursor-reactive 3D stage (MotionValue + Spring -> zero React rerenders)
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 110, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 110, damping: 22 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [7, -7]);
  const spotX = useTransform(smoothX, [-0.5, 0.5], ["30%", "70%"]);
  const spotY = useTransform(smoothY, [-0.5, 0.5], ["30%", "70%"]);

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

  // Observe viewport visibility & tab visibility to pause offscreen animations & video
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        const vid = videoRef.current;
        if (vid && autoplayAllowed) {
          if (entry.isIntersecting && isPlaying && !document.hidden) {
            vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        }
      },
      { threshold: 0.15 }
    );
    const onVisibility = () => {
      const vid = videoRef.current;
      if (document.hidden) {
        setInView(false);
        vid?.pause();
      } else {
        setInView(true);
        if (vid && autoplayAllowed && isPlaying) vid.play().catch(() => {});
      }
    };
    obs.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [autoplayAllowed, isPlaying]);

  // Fast, high-impact "Technology Reborn" cycle (~2.2s per beat)
  useEffect(() => {
    if (!animationsEnabled || !inView || hasRealHeroVideo) {
      setScene("restored");
      return;
    }
    const sequence: HeroScene[] = ["damaged", "exploded", "restored"];
    let idx = 0;
    setScene("damaged");
    const interval = window.setInterval(() => {
      idx = (idx + 1) % sequence.length;
      setScene(sequence[idx]);
    }, 2200);
    return () => window.clearInterval(interval);
  }, [animationsEnabled, inView, hasRealHeroVideo]);

  const triggerInteractiveBurst = () => {
    if (!animationsEnabled) return;
    setBurstKey((k) => k + 1);
    setScene((prev) => (prev === "damaged" ? "exploded" : prev === "exploded" ? "restored" : "damaged"));
  };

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
      {/* Subtle Engineering Grid & Cursor-Responsive Ambient Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(197,155,67,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(197,155,67,0.35) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
      <motion.div
        aria-hidden="true"
        style={
          mode === "cinematic"
            ? { left: spotX, top: spotY, transform: "translate(-50%, -50%)" }
            : { right: "-6rem", top: "4rem" }
        }
        className="pointer-events-none absolute h-[480px] w-[480px] rounded-full bg-[#C59B43]/15 blur-[130px]"
      />

      {/* Custom Hero Video Backdrop when configured in Website Motion Studio */}
      {videoAvailable && autoplayAllowed && (
        <div className="pointer-events-none absolute inset-0 lg:left-1/2" aria-hidden="true">
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={heroPoster}
            onError={() => setVideoAvailable(false)}
            className="h-full w-full object-cover object-center opacity-90"
          >
            <source src={heroMobileMp4} media="(max-width: 767px)" type="video/mp4" />
            <source src={heroWebm} type="video/webm" />
            <source src={heroDesktopMp4} type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#080F1C] via-[#080F1C]/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080F1C] via-transparent to-[#080F1C]/50" />
        </div>
      )}

      <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:min-h-[640px] lg:grid-cols-12 lg:gap-6 lg:py-14">
        {/* Left Editorial Column (50%) */}
        <div className="relative z-10 min-w-0 lg:col-span-6">
          <motion.p
            initial={animationsEnabled ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#C59B43]"
          >
            {wx?.hero_eyebrow || "PRECISION. CONVENIENCE. CARE."}
          </motion.p>

          <h1 className="mt-3 font-display text-3xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
            <span className="block overflow-hidden">
              <motion.span
                initial={animationsEnabled ? { y: "100%", opacity: 0 } : false}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                {wx?.hero_headline_primary || "Life doesn't stop when your phone breaks."}
              </motion.span>
            </span>
            <span className="mt-1 block overflow-hidden">
              <motion.span
                initial={animationsEnabled ? { y: "100%", opacity: 0 } : false}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="block text-[#C59B43]"
              >
                {wx?.hero_headline_accent || "Neither do we."}
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={animationsEnabled ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22 }}
            className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            {wx?.hero_description || "Professional device repairs, delivered directly to your doorstep."}
          </motion.p>

          {/* Primary & Secondary CTAs */}
          <motion.div
            initial={animationsEnabled ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/repair/mobile-repair"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C59B43] px-7 text-sm font-bold text-[#080F1C] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#d8af57] active:scale-[0.98]"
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
          </motion.div>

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
        </div>

        {/* Right Dominant 50% Living Product Stage — "Technology Reborn" */}
        <div className="relative flex min-h-[380px] items-center justify-center sm:min-h-[480px] lg:col-span-6 lg:min-h-[580px]">
          {!hasRealHeroVideo && (
            <motion.div
              onClick={triggerInteractiveBurst}
              style={
                mode === "cinematic"
                  ? { rotateX, rotateY, transformPerspective: 1200 }
                  : undefined
              }
              animate={
                animationsEnabled && inView
                  ? {
                      y: scene === "damaged" ? [0, -5, 4, 0] : [0, -14, 0],
                      rotateZ: scene === "damaged" ? [0, -1.8, 1.4, 0] : 0,
                    }
                  : undefined
              }
              transition={
                animationsEnabled && inView
                  ? {
                      duration: scene === "damaged" ? 0.55 : 4.2,
                      repeat: scene === "damaged" ? 0 : Infinity,
                      ease: "easeInOut",
                    }
                  : undefined
              }
              className="relative flex h-[380px] w-full cursor-pointer items-center justify-center sm:h-[470px] lg:h-[580px]"
            >
              {/* 60fps Glass Shard, Shockwave & Golden Spark Canvas */}
              <HeroKineticFX scene={scene} burstKey={burstKey} enabled={animationsEnabled && inView} />

              {/* Rotating Orbital Precision Telemetry Rings */}
              {animationsEnabled && (
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
                  className="pointer-events-none absolute h-[310px] w-[310px] rounded-full border border-dashed border-[#C59B43]/30 sm:h-[390px] sm:w-[390px] lg:h-[460px] lg:w-[460px]"
                />
              )}
              {animationsEnabled && (
                <motion.div
                  aria-hidden="true"
                  animate={{ rotate: -360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  className="pointer-events-none absolute h-[250px] w-[250px] rounded-full border border-[#163E7A]/50 sm:h-[320px] sm:w-[320px] lg:h-[380px] lg:w-[380px]"
                />
              )}

              {/* Layer 1: Impact / Damaged OLED Display */}
              <motion.img
                src="/devices/phone-damaged.webp"
                alt="Damaged smartphone display prior to restoration"
                animate={{
                  opacity: scene === "damaged" ? 1 : 0,
                  scale: scene === "damaged" ? 1.08 : 0.9,
                  rotateY: scene === "damaged" ? 12 : -18,
                }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-full w-full object-contain mix-blend-lighten drop-shadow-[0_32px_64px_rgba(0,0,0,0.75)] [mask-image:radial-gradient(closest-side,black_60%,transparent_98%)]"
              />

              {/* Layer 2: Photorealistic Exploded Hardware Composition */}
              <motion.img
                src="/devices/phone-exploded-studio.jpg"
                alt="Exploded internal smartphone hardware components"
                animate={{
                  opacity: scene === "exploded" ? 1 : 0,
                  scale: scene === "exploded" ? 1.12 : 0.88,
                  rotateY: scene === "exploded" ? -10 : 12,
                }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-full w-full object-contain mix-blend-lighten drop-shadow-[0_32px_64px_rgba(0,0,0,0.75)] [mask-image:radial-gradient(closest-side,black_64%,transparent_98%)]"
              />

              {/* Layer 3: Reborn Flawless Restored OLED Smartphone */}
              <motion.img
                src="/devices/phone-restored.webp"
                alt="Restored flagship smartphone with calibrated OLED display"
                animate={{
                  opacity: scene === "restored" ? 1 : 0,
                  scale: scene === "restored" ? 1.06 : 0.92,
                  rotateY: scene === "restored" ? -6 : 16,
                }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-full w-full object-contain mix-blend-lighten drop-shadow-[0_32px_64px_rgba(0,0,0,0.75)] [mask-image:radial-gradient(closest-side,black_60%,transparent_98%)]"
              />

              {/* High-Speed Golden Diagnostic Scan Beam during Exploded Scene */}
              {animationsEnabled && scene === "exploded" && (
                <motion.div
                  aria-hidden="true"
                  initial={{ top: "10%", opacity: 0 }}
                  animate={{ top: ["10%", "88%", "15%"], opacity: [0, 1, 0] }}
                  transition={{ duration: 1.6, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-x-10 z-30 h-1 bg-gradient-to-r from-transparent via-[#FDE68A] to-transparent shadow-[0_0_28px_rgba(197,155,67,0.95)]"
                />
              )}

              {/* Metallic Rebirth Reflection Sweep */}
              {animationsEnabled && scene === "restored" && (
                <motion.div
                  aria-hidden="true"
                  initial={{ x: "-90%", opacity: 0 }}
                  animate={{ x: "90%", opacity: [0, 0.55, 0] }}
                  transition={{ duration: 1.1, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-y-8 z-30 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                />
              )}
            </motion.div>
          )}

          {videoAvailable && autoplayAllowed && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause background hero video" : "Play background hero video"}
              className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#080F1C]/80 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur transition hover:border-[#C59B43]"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{isPlaying ? "Pause Video" : "Play Video"}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
