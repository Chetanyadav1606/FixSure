"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { DeviceModel } from "@/lib/types";

export function CinematicHero() {
  const router = useRouter();
  const { selectedCity, setCityModalOpen } = useFixSure();
  const [heroQuery, setHeroQuery] = useState("");
  const [heroResults, setHeroResults] = useState<DeviceModel[]>([]);

  // Subtle mouse-responsive parallax on desktop
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const deviceRotateY = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const deviceRotateX = useTransform(smoothY, [-0.5, 0.5], [6, -6]);
  const cardShiftX = useTransform(smoothX, [-0.5, 0.5], [10, -10]);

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

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative overflow-hidden bg-[#050D1A] text-white"
    >
      {/* Architectural Grid + Radial Metallic Gold & Royal Blue Lighting */}
      <div className="bg-arch-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-royal-700/25 blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-0 h-[460px] w-[460px] rounded-full bg-gold-500/15 blur-[130px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
        {/* Left Editorial Stage */}
        <div className="min-w-0 lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-gold-500/35 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-400 backdrop-blur-md"
          >
            <img src="/brand/fixsure-emblem.svg" alt="" className="h-4 w-4" />
            <span>Mobile Repair At Your Doorstep</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mt-6 font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.65rem]"
          >
            We Come.{" "}
            <span className="block sm:inline">We Fix.</span>
            <span className="mt-1 block text-gold-gradient">You Relax.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            Fast. Reliable. Professional. Flagship-grade doorstep care for your iPhone, Android, iPad, MacBook, and Apple Watch—with genuine parts and transparent INR pricing.
          </motion.p>

          {/* Concierge Search + City Command Bar */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="relative mt-8 max-w-xl"
          >
            <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white p-2 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] sm:flex-row sm:items-center sm:rounded-full">
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-ivory px-4 text-sm font-semibold text-navy-900 transition hover:bg-gold-100 sm:rounded-full"
              >
                <MapPin className="h-4 w-4 text-gold-600" />
                <span>{selectedCity?.name || "Select City"}</span>
              </button>
              <div className="flex flex-1 items-center px-2">
                <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search iPhone 15, MacBook..."
                  className="h-10 w-full bg-transparent text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <Link
                href="/repair/mobile-repair"
                className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 text-sm font-bold text-gold-400 transition hover:bg-royal-700 hover:text-white sm:rounded-full"
              >
                <span>Book Repair</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {heroResults.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 text-navy-900 shadow-2xl">
                {heroResults.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => router.push(`/brand-issues/${m.slug}`)}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-ivory"
                  >
                    <div>
                      <div className="text-sm font-semibold">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.brand_name}</div>
                    </div>
                    <span className="text-xs font-semibold text-royal-700">Configure →</span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Service Pillars & Direct Call/WhatsApp */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.32 }}
            className="mt-7 space-y-4"
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-gold-400" />
                Doorstep Service
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-gold-400" />
                Genuine Parts
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-gold-400" />
                Expert Technicians
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-gold-400" />
                Quick &amp; Reliable
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="tel:+919152613559"
                className="inline-flex items-center gap-2 rounded-full border border-gold-500/60 bg-gold-500/15 px-4 py-2 text-xs font-bold text-gold-400 transition hover:bg-gold-500 hover:text-navy-950"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="tabular-inr">Call: 9152613559</span>
              </a>
              <a
                href="https://wa.me/919152613559?text=Hi%20FixSure%2C%20I%20need%20a%20device%20repair."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500 hover:text-navy-950"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp: 9152613559</span>
              </a>
            </div>
          </motion.div>
        </div>

        {/* Right 3D-Perspective Flagship Hardware + Doorstep Stage */}
        <div className="min-w-0 lg:col-span-6">
          <div className="relative mx-auto flex max-w-lg items-center justify-center py-4">
            {/* Ambient Gold Halo behind Hardware */}
            <div
              className="pointer-events-none absolute h-72 w-72 rounded-full bg-gold-500/20 blur-[90px]"
              aria-hidden="true"
            />

            {/* 3D Perspective Flagship Smartphone Chassis */}
            <motion.div
              style={{
                rotateY: deviceRotateY,
                rotateX: deviceRotateX,
                transformPerspective: 1100,
              }}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15 }}
              className="relative w-full max-w-[270px] sm:max-w-[310px]"
            >
              <div className="relative overflow-hidden rounded-[42px] border-[3px] border-gold-500/50 bg-gradient-to-b from-[#13294B] via-[#09182E] to-[#050D1A] p-3 shadow-[0_35px_90px_-20px_rgba(0,0,0,0.85)]">
                {/* Inner OLED Screen Frame */}
                <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#061122]">
                  {/* Dynamic Island */}
                  <div className="mx-auto mt-3 h-5 w-24 rounded-full bg-black/90 ring-1 ring-white/10" />

                  {/* Technician Photography cleanly framed inside Flagship Viewport */}
                  <div className="mt-3 px-2.5 pb-3">
                    <div className="overflow-hidden rounded-2xl border border-white/10">
                      <img
                        src="/brand/doorstep-technician-hero.webp"
                        alt="FixSure precision technician performing doorstep smartphone repair"
                        className="aspect-[3/4] w-full object-cover object-center"
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between rounded-xl border border-gold-500/25 bg-white/[0.04] px-3 py-2.5">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-gold-400">
                          Precision Doorstep Care
                        </p>
                        <p className="text-xs font-medium text-white">
                          Repaired in front of you
                        </p>
                      </div>
                      <ShieldCheck className="h-5 w-5 text-gold-400" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Floating Telemetry Card - Top Right */}
            <motion.div
              style={{ x: cardShiftX }}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="absolute -right-8 top-12 hidden rounded-2xl border border-white/15 bg-navy-950/90 px-4 py-3 shadow-2xl backdrop-blur-xl lg:block xl:-right-4"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-gold-400">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pay After Service</span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Verify before you pay
              </p>
            </motion.div>

            {/* Floating Telemetry Card - Bottom Left */}
            <motion.div
              style={{ x: cardShiftX }}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="absolute -left-10 bottom-28 hidden rounded-2xl border border-gold-500/30 bg-navy-950/90 px-4 py-3 shadow-2xl backdrop-blur-xl lg:block xl:-left-8"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-400">
                Upfront INR Quotes
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Warranty on every repair
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
