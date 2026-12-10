"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Category, DeviceModel } from "@/lib/types";

interface RepairIssueSummary {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  estimated_duration_mins: number;
  warranty_days: number;
}

export default function PricingPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [issues, setIssues] = useState<RepairIssueSummary[]>([]);
  const [popularModels, setPopularModels] = useState<DeviceModel[]>([]);

  useEffect(() => {
    apiFetch<Category[]>("/catalog/categories").then(setCategories).catch(() => {});
    apiFetch<RepairIssueSummary[]>("/catalog/issues").then(setIssues).catch(() => {});
    apiFetch<DeviceModel[]>("/catalog/models?popular_only=true&limit=8").then(setPopularModels).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C59B43]">
          Transparent INR Pricing
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] sm:text-4xl">
          Upfront Model-Specific Repair Quotes. Zero Hidden Visit Fees.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Every FixSure quote is calculated dynamically from your exact device brand, model, and selected repair service. Free doorstep diagnostic assessment before any repair begins, and Pay After Service once tested in front of you.
        </p>
      </div>

      {/* Category Quick Entry */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/repair/${c.slug}`}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#C59B43]"
          >
            <p className="font-display text-lg font-bold text-[#0B1F3A]">{c.name}</p>
            <p className="mt-1 text-xs text-slate-500">{c.description || "Select brand & model for exact INR quote"}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#C59B43]">
              Check Model Prices <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      {/* Standard Repair Services & Warranty */}
      <div className="mt-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
          Supported Repair Services &amp; Warranty Coverage
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {issues.map((iss) => (
            <div key={iss.id} className="rounded-2xl bg-[#F9F8F6] p-4">
              <p className="font-display text-sm font-bold text-[#0B1F3A]">{iss.name}</p>
              {iss.description && <p className="mt-1 text-xs text-slate-600">{iss.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#C59B43]" /> ~{iss.estimated_duration_mins} mins
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C59B43]" /> {iss.warranty_days}-day warranty
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Popular Device Models */}
      {popularModels.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Check Exact Quotes for Popular Devices
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popularModels.map((m) => (
              <Link
                key={m.id}
                href={`/brand-issues/${m.slug}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#0B1F3A] transition hover:border-[#C59B43]"
              >
                <span>{m.name}</span>
                <ArrowRight className="h-4 w-4 text-[#C59B43]" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-4 rounded-2xl bg-[#0B1F3A] p-6 text-xs text-slate-200">
        {["Upfront INR Quotes", "No Hidden Visit Charges", "Pay After Service", "Up to 90-Day Warranty"].map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-[#C59B43]" /> {item}
          </span>
        ))}
      </div>
    </div>
  );
}
