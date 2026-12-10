import React from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles, Wrench } from "lucide-react";

export default function AboutUsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
            About FixSure
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            Quiet Technical Luxury in Doorstep Device Care
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            FixSure was built around a simple conviction: repairing an essential smartphone, tablet, MacBook, or smartwatch should feel calm, transparent, and trustworthy—not uncertain or inconvenient.
          </p>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Our trained technicians arrive at your doorstep with organized precision tools, clear upfront INR pricing, and verifiable post-service checks before payment.
          </p>
          <div className="mt-6">
            <Link
              href="/repair/mobile-repair"
              className="inline-flex h-11 items-center rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-royal-700"
            >
              Book a Repair
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-2xl border border-gold-500/30 bg-gradient-to-br from-[#F9F8F6] via-white to-[#EFECE4] p-10 shadow-card">
            <img
              src="/brand/fixsure-logo-full.png"
              alt="FixSure — Your Reliable Fix official brand mark"
              className="max-h-36 w-auto object-contain drop-shadow-md"
            />
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Wrench,
            title: "Precision Tooling",
            desc: "Every doorstep visit uses ESD-safe mats and calibrated precision drivers.",
          },
          {
            icon: ShieldCheck,
            title: "Clear Accountability",
            desc: "Itemized digital receipts, booking status history, and issue-specific warranty terms.",
          },
          {
            icon: Sparkles,
            title: "Doorstep & Pick-Up",
            desc: "On-site convenience for screens and batteries; lab Pick & Drop for board-level care.",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="rounded-2xl bg-white p-6 shadow-card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-navy-900">{card.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
