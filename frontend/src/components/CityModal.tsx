"use client";

import React from "react";
import { Check, MapPin, X } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";

export function CityModal() {
  const { cities, selectedCity, setSelectedCity, isCityModalOpen, setCityModalOpen } = useFixSure();

  if (!isCityModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
              Service Coverage
            </p>
            <h2 className="font-display text-xl font-bold text-navy-900">
              Select Your City
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCityModalOpen(false)}
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
            aria-label="Close city selector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cities.map((c) => {
            const active = selectedCity?.id === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCity(c);
                  setCityModalOpen(false);
                }}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                  active
                    ? "border-gold-500 bg-gold-100/60 text-navy-900"
                    : "border-slate-200 bg-white text-navy-900 hover:border-royal-700/40 hover:bg-ivory"
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    <MapPin className="h-3.5 w-3.5 text-gold-600" />
                    <span>{c.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{c.state}</div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-gold-600" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
