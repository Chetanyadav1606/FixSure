"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Building2, MessageCircle, Phone, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";

const JOURNEY_STEPS = [
  { step: "01", title: "Select Your Device", desc: "Choose brand and exact model in seconds." },
  { step: "02", title: "Choose the Repair", desc: "See transparent INR pricing & applicable warranty." },
  { step: "03", title: "Book an Appointment", desc: "Verify pincode & pick a convenient slot." },
  { step: "04", title: "Technician Arrives", desc: "Verified specialist arrives with ESD-safe tools." },
  { step: "05", title: "Device Is Repaired", desc: "Precision component restoration & calibration." },
  { step: "06", title: "Verify & Pay", desc: "Inspect your repaired device and pay per policy." },
];

export function CraftsmanshipSection() {
  const { siteConfig } = useFixSure();
  const { mode } = useAnimationMode(siteConfig);
  const journeyRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: journeyRef,
    offset: ["start 85%", "end 55%"],
  });
  const routeScaleX = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
      {/* 6-Stage Doorstep Journey with Scroll-Drawn Golden Route */}
      <div ref={journeyRef} className="rounded-3xl bg-navy-900 p-8 text-white shadow-2xl sm:p-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
            How FixSure Works
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold sm:text-3xl">
            Six Seamless Steps from Cracked to Restored
          </h2>
        </div>

        {/* Continuous Scroll-Driven Golden Route (Desktop) */}
        <div className="mt-8 hidden h-0.5 w-full overflow-hidden rounded-full bg-white/10 lg:block" aria-hidden="true">
          <motion.div
            style={mode !== "essential" ? { scaleX: routeScaleX, transformOrigin: "left" } : undefined}
            className="h-full w-full bg-gradient-to-r from-[#C59B43]/60 via-[#C59B43] to-[#FDE68A]"
          />
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {JOURNEY_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
            >
              <span className="font-display text-xl font-bold text-gold-400">
                {item.step}
              </span>
              <h3 className="mt-2.5 font-display text-base font-bold text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Editorial Craftsmanship & Direct Concierge */}
      <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <div className="overflow-hidden rounded-3xl border border-gold-500/30 bg-navy-950 shadow-xl">
            <img
              src="/brand/doorstep-technician-hero.webp"
              alt="FixSure technician with ESD-safe repair toolkit"
              className="aspect-[4/5] w-full object-cover object-center"
            />
          </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">
              Precision Craftsmanship
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              We Come To You. Save Time &amp; Hassle.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              Fast Service | Best Quality. Every FixSure doorstep visit is backed by structured diagnostics, clean ESD-safe tooling, and clear accountability.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <ShieldCheck className="h-6 w-6 text-gold-600" />
              <h3 className="mt-3 font-display text-sm font-bold text-navy-900">
                Warranty on Repairs
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Itemized coverage displayed before you book.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <Sparkles className="h-6 w-6 text-gold-600" />
              <h3 className="mt-3 font-display text-sm font-bold text-navy-900">
                100% Satisfaction
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Test your device thoroughly before paying.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-card">
              <Wrench className="h-6 w-6 text-gold-600" />
              <h3 className="mt-3 font-display text-sm font-bold text-navy-900">
                Safe Handling
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Your device stays in your sight at your doorstep.
              </p>
            </div>
          </div>

          {/* Highlighted Clickable Call / WhatsApp Strip */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold-500/40 bg-navy-900 p-6 text-white sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-400">
                Direct Doorstep Desk
              </p>
              <p className="mt-1 font-display text-lg font-bold">
                Call or WhatsApp <span className="tabular-inr text-gold-400">9152613559</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href="tel:+919152613559"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gold-500 px-5 text-xs font-bold text-navy-950 transition hover:bg-gold-400"
              >
                <Phone className="h-4 w-4" />
                <span>Call Now</span>
              </a>
              <a
                href="https://wa.me/919152613559?text=Hi%20FixSure%2C%20I%20would%20like%20to%20book%20a%20repair."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-bold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Section G — Business & Corporate B2B Repair */}
      <div className="mt-14 rounded-3xl border border-slate-200/80 bg-white p-7 shadow-card sm:p-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#C59B43]">
              <Building2 className="h-4 w-4" />
              <span>FixSure For Business</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0B1F3A] sm:text-3xl">
              Corporate Device Fleet &amp; Bulk Repair Care
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Dedicated priority turnaround, GST invoicing, and scheduled pickup-and-drop maintenance for corporate smartphones, tablets, and MacBooks.
            </p>
          </div>
          <Link
            href="/contact?subject=Corporate+B2B+Enquiry"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#0B1F3A] bg-[#0B1F3A] px-6 py-3 text-xs font-bold text-white transition hover:bg-[#163E7A]"
          >
            <span>Submit Corporate Enquiry</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Section H — Final Cinematic Brand Experience */}
      <div className="relative mt-10 overflow-hidden rounded-3xl bg-[#080F1C] px-6 py-12 text-white shadow-2xl sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-[#C59B43]/15 blur-[100px]"
        />
        <div className="relative z-10 grid items-center gap-8 md:grid-cols-12">
          <div className="text-center md:col-span-7 md:text-left">
            <img
              src="/brand/fixsure-logo-inverse.png"
              alt="FixSure"
              className="mx-auto h-9 w-auto object-contain md:mx-0"
            />
            <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.26em] text-[#C59B43]">
              YOUR RELIABLE FIX
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-4xl">
              Life Happens. FixSure Fixes.
            </h2>
            <p className="mt-3 max-w-xl text-sm text-slate-300">
              Select your device model, view transparent INR pricing, and schedule a verified technician visit at your doorstep.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link
                href="/repair/mobile-repair"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C59B43] px-7 text-sm font-bold text-[#080F1C] shadow-lg transition hover:bg-[#d8ae56] active:scale-[0.98]"
              >
                <span>Book My Repair</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="flex items-center justify-center md:col-span-5">
            <motion.img
              src="/devices/phone-restored.webp"
              alt="Restored flagship smartphone"
              animate={mode !== "essential" ? { y: [0, -8, 0] } : undefined}
              transition={mode !== "essential" ? { duration: 5, repeat: Infinity, ease: "easeInOut" } : undefined}
              className="h-56 w-auto object-contain mix-blend-lighten [mask-image:radial-gradient(closest-side,black_55%,transparent_98%)] sm:h-64"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
