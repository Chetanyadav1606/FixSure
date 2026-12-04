"use client";

import React, { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";

export default function FaqPage() {
  const { siteConfig } = useFixSure();
  const items = siteConfig?.faqs?.items || [];
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = items.filter(
    (i) =>
      !query.trim() ||
      i.q.toLowerCase().includes(query.toLowerCase()) ||
      i.a.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
          Help Center
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">
          Frequently Asked Questions
        </h1>
        <div className="mx-auto mt-6 flex h-12 max-w-lg items-center rounded-full border border-slate-200 bg-white px-4 shadow-sm">
          <Search className="mr-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for answers..."
            className="w-full bg-transparent text-sm text-navy-900 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-10 space-y-3">
        {filtered.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="rounded-2xl bg-white shadow-card">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-6 py-4 text-left"
              >
                <span className="font-display text-base font-semibold text-navy-900">
                  {item.q}
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-gold-600 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
