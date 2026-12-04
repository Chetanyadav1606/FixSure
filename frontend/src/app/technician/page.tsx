"use client";

import React, { useEffect, useState } from "react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Booking } from "@/lib/types";

export default function TechnicianDashboardPage() {
  const { user, authLoading, setAuthModalOpen } = useFixSure();
  const [jobs, setJobs] = useState<Booking[]>([]);
  const [notesByCode, setNotesByCode] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const loadJobs = () => {
    apiFetch<Booking[]>("/technician/bookings").then(setJobs).catch(() => {});
  };

  useEffect(() => {
    if (user && (user.role === "technician" || user.role === "admin")) {
      loadJobs();
    }
  }, [user]);

  if (authLoading) return <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">Loading...</div>;

  if (!user || (user.role !== "technician" && user.role !== "admin")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl bg-white p-8 shadow-card">
          <h1 className="font-display text-2xl font-bold text-navy-900">Technician Portal</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with an authorized FixSure technician account to view assigned appointments.
          </p>
          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 h-11 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white"
            >
              Technician Login
            </button>
          )}
        </div>
      </div>
    );
  }

  const updateJob = async (code: string, status: "in_progress" | "completed", markPaid: boolean) => {
    setMsg(null);
    await apiFetch(`/technician/bookings/${code}/update`, {
      method: "POST",
      body: JSON.stringify({
        status,
        diagnostic_notes: notesByCode[code] || "Standard post-repair diagnostics passed.",
        mark_paid: markPaid,
      }),
    });
    setMsg(`Booking ${code} updated to ${status}.`);
    loadJobs();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-navy-900 p-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">Field Operations</p>
        <h1 className="mt-1 font-display text-2xl font-bold">
          Assigned Appointments — {user.name || user.phone}
        </h1>
      </div>

      {msg && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {jobs.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600 shadow-card">
            No bookings assigned yet.
          </div>
        ) : (
          jobs.map((j) => (
            <div key={j.id} className="rounded-2xl bg-white p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-display text-lg font-bold text-navy-900">{j.booking_code}</span>
                  <span className="ml-3 text-sm font-medium text-slate-700">{j.device_model_name}</span>
                </div>
                <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold uppercase text-navy-900">
                  {j.status}
                </span>
              </div>

              <div className="mt-4 grid gap-3 text-xs text-slate-600 sm:grid-cols-2">
                <div>
                  <p><strong className="text-navy-900">Schedule:</strong> {j.repair_date} · {j.repair_time_label}</p>
                  <p className="mt-1"><strong className="text-navy-900">Customer:</strong> {j.customer_name} ({j.customer_phone})</p>
                </div>
                <div>
                  <p><strong className="text-navy-900">Address:</strong> {j.address_snapshot.flat_no}, {j.address_snapshot.street_address}, {j.address_snapshot.area} ({j.pincode})</p>
                  <p className="mt-1"><strong className="text-navy-900">Amount Due:</strong> {formatINR(j.total_inr)} ({j.payment_status})</p>
                </div>
              </div>

              {!["completed", "cancelled"].includes(j.status) && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <input
                    type="text"
                    value={notesByCode[j.booking_code] || ""}
                    onChange={(e) => setNotesByCode({ ...notesByCode, [j.booking_code]: e.target.value })}
                    placeholder="Diagnostic / repair completion notes..."
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />
                  <div className="flex flex-wrap gap-2">
                    {j.status === "assigned" && (
                      <button
                        type="button"
                        onClick={() => updateJob(j.booking_code, "in_progress", false)}
                        className="h-9 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white"
                      >
                        Start Repair
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateJob(j.booking_code, "completed", true)}
                      className="h-9 rounded-xl bg-gold-500 px-4 text-xs font-bold text-navy-950"
                    >
                      Mark Completed & Paid
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
