"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Calendar, CheckCircle2, MapPin, Printer, ShieldCheck } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import type { Booking } from "@/lib/types";

export default function BookingConfirmationPage() {
  const params = useParams<{ code: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Booking>(`/bookings/${encodeURIComponent(params.code)}`)
      .then(setBooking)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load booking."));
  }, [params.code]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl bg-white p-8 shadow-card">
          <h1 className="font-display text-xl font-bold text-navy-900">Booking Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link href="/track" className="mt-5 inline-block text-sm font-semibold text-royal-700">
            Track with Booking Code & Phone →
          </Link>
        </div>
      </div>
    );
  }

  if (!booking) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500">Loading booking details...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                Booking Reference
              </p>
              <h1 className="font-display text-2xl font-bold text-navy-900">
                {booking.booking_code}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-navy-900 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400">
              {booking.status}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-navy-900 hover:bg-ivory"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Receipt</span>
            </button>
          </div>
        </div>

        {/* Summary Grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-ivory p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-600">
              <Calendar className="h-3.5 w-3.5" />
              <span>Appointment Window</span>
            </div>
            <p className="mt-1 text-sm font-bold text-navy-900">
              {booking.repair_date} · {booking.repair_time_label}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Device: {booking.device_model_name} ({booking.service_mode})
            </p>
          </div>

          <div className="rounded-xl bg-ivory p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-600">
              <MapPin className="h-3.5 w-3.5" />
              <span>Service Location</span>
            </div>
            <p className="mt-1 text-sm font-bold text-navy-900">
              {booking.address_snapshot.flat_no}, {booking.address_snapshot.street_address}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {booking.address_snapshot.area}, {booking.city_name} — {booking.pincode}
            </p>
          </div>
        </div>

        {/* Itemized Services */}
        <div className="mt-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-navy-900">
            Repair Services
          </h2>
          <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {booking.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-navy-900">{item.issue_name_snapshot}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                    {item.warranty_days_snapshot}-day service warranty
                  </p>
                </div>
                <span className="tabular-inr font-bold text-navy-900">
                  {formatINR(item.unit_price_inr_snapshot)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 text-right text-sm">
            <p className="text-slate-600">Subtotal: <span className="tabular-inr font-semibold">{formatINR(booking.subtotal_inr)}</span></p>
            {Number(booking.discount_inr) > 0 && (
              <p className="text-emerald-700">Discount ({booking.coupon_code}): <span className="tabular-inr">-{formatINR(booking.discount_inr)}</span></p>
            )}
            <p className="font-display text-lg font-bold text-navy-900">
              Total ({booking.payment_method === "pay_after_service" ? "Pay after Service" : booking.payment_status}):{" "}
              <span className="tabular-inr">{formatINR(booking.total_inr)}</span>
            </p>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-navy-900">
            Status Timeline
          </h2>
          <ol className="mt-4 space-y-3">
            {booking.status_history.map((h) => (
              <li key={h.id} className="flex items-start gap-3 text-xs">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-gold-500" />
                <div>
                  <p className="font-bold uppercase text-navy-900">{h.to_status}</p>
                  {h.notes && <p className="text-slate-600">{h.notes}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex justify-between border-t border-slate-100 pt-5 text-sm">
          <Link href="/dashboard" className="font-semibold text-royal-700 hover:underline">
            Go to My Dashboard →
          </Link>
          <Link href="/" className="font-semibold text-slate-500 hover:text-navy-900">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
