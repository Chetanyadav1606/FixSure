"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import type { Booking } from "@/lib/types";

export default function TrackBookingPage() {
  const [code, setCode] = useState("");
  const [last4, setLast4] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBooking(null);
    setLoading(true);
    try {
      const qs = last4.trim().length === 4 ? `?phone_last4=${encodeURIComponent(last4.trim())}` : "";
      const res = await apiFetch<Booking>(`/bookings/${encodeURIComponent(code.trim().toUpperCase())}${qs}`);
      setBooking(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking not found.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
          Order Tracking
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          Track Your FixSure Booking
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter your booking code (e.g. FS-A1B2C3) and the last 4 digits of your registered mobile number.
        </p>

        <form onSubmit={handleTrack} className="mt-6 grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Booking Code (FS-...)"
            className="h-11 rounded-xl border border-slate-300 px-3.5 text-sm uppercase focus:border-royal-700 focus:outline-none"
          />
          <input
            type="text"
            maxLength={4}
            value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, ""))}
            placeholder="Last 4 digits of phone"
            className="h-11 rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 text-sm font-semibold text-white hover:bg-royal-700"
          >
            <Search className="h-4 w-4 text-gold-400" />
            <span>{loading ? "Checking..." : "Track Status"}</span>
          </button>
        </form>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {booking && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-ivory p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-900">
                  {booking.booking_code} — {booking.device_model_name}
                </h2>
                <p className="text-xs text-slate-600">
                  {booking.repair_date} · {booking.repair_time_label} · {booking.city_name}
                </p>
              </div>
              <span className="rounded-full bg-navy-900 px-3 py-1 text-xs font-bold uppercase text-gold-400">
                {booking.status}
              </span>
            </div>
            <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-xs">
              {booking.status_history.map((h) => (
                <div key={h.id} className="flex items-center justify-between">
                  <span className="font-semibold uppercase text-navy-900">{h.to_status}</span>
                  <span className="text-slate-500">{h.notes}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-slate-200 pt-3 text-right text-sm font-bold text-navy-900">
              Total: <span className="tabular-inr">{formatINR(booking.total_inr)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
