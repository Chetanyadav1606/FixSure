"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, ShieldCheck, Trash2, User as UserIcon } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Booking } from "@/lib/types";

interface AddressItem {
  id: number;
  label: string;
  flat_no: string;
  street_address: string;
  area: string;
  pincode: string;
  state: string;
}

interface SupportTicket {
  id: number;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export default function CustomerDashboardPage() {
  const { user, authLoading, setAuthModalOpen, refreshUser } = useFixSure();
  const [tab, setTab] = useState<"bookings" | "addresses" | "profile" | "support">("bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [supportMsg, setSupportMsg] = useState("");

  const loadData = () => {
    apiFetch<Booking[]>("/bookings/mine").then(setBookings).catch(() => {});
    apiFetch<AddressItem[]>("/customer/addresses").then(setAddresses).catch(() => {});
    apiFetch<SupportTicket[]>("/customer/support").then(setTickets).catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setEmail(user.email || "");
    loadData();
  }, [user]);

  if (authLoading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">Loading dashboard...</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl bg-white p-8 shadow-card">
          <h1 className="font-display text-2xl font-bold text-navy-900">Sign In to View Your Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Access your active bookings, saved addresses, receipts, and warranty details.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="mt-6 h-11 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white hover:bg-royal-700"
          >
            Login with Mobile OTP
          </button>
        </div>
      </div>
    );
  }

  const handleCancel = async (code: string) => {
    try {
      await apiFetch(`/bookings/${code}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by customer from dashboard" }),
      });
      loadData();
    } catch {
      // ignore
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    await apiFetch("/auth/me", {
      method: "PATCH",
      body: JSON.stringify({ name, email }),
    });
    await refreshUser();
    setProfileMsg("Profile updated.");
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/customer/support", {
      method: "POST",
      body: JSON.stringify({
        name: user.name || "Customer",
        email: user.email,
        phone: user.phone,
        subject: subject || "Support Request",
        message: supportMsg,
      }),
    });
    setSubject("");
    setSupportMsg("");
    loadData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">Customer Portal</p>
          <h1 className="mt-1 font-display text-2xl font-bold">
            Welcome, {user.name || user.phone}
          </h1>
        </div>
        <Link
          href="/repair/mobile-repair"
          className="inline-flex h-10 items-center rounded-xl bg-gold-500 px-5 text-xs font-bold text-navy-950 hover:bg-gold-400"
        >
          + Book New Repair
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "bookings", label: `My Bookings (${bookings.length})` },
          { id: "addresses", label: `Saved Addresses (${addresses.length})` },
          { id: "profile", label: "Profile" },
          { id: "support", label: "Support Requests" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? "bg-navy-900 text-white"
                : "border border-slate-200 bg-white text-navy-900 hover:border-gold-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "bookings" && (
        <div className="mt-6 space-y-4">
          {bookings.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-card">
              <p className="text-sm text-slate-600">You have no bookings yet.</p>
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="rounded-2xl bg-white p-6 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <span className="font-display text-lg font-bold text-navy-900">
                      {b.booking_code}
                    </span>
                    <span className="ml-3 text-sm font-medium text-slate-600">
                      {b.device_model_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold uppercase text-navy-900">
                      {b.status}
                    </span>
                    <span className="tabular-inr font-display text-base font-bold text-navy-900">
                      {formatINR(b.total_inr)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                  <div className="flex flex-wrap gap-4">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-gold-600" />
                      {b.repair_date} · {b.repair_time_label}
                    </span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-gold-600" />
                      {b.items.map((i) => `${i.issue_name_snapshot} (${i.warranty_days_snapshot}d)`).join(", ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link href={`/booking/${b.booking_code}`} className="font-semibold text-royal-700 hover:underline">
                      View Receipt & Track →
                    </Link>
                    {!["in_progress", "completed", "cancelled"].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b.booking_code)}
                        className="font-semibold text-red-700 hover:underline"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "addresses" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="flex items-start justify-between rounded-2xl bg-white p-5 shadow-card">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-gold-600" />
                <div className="text-sm">
                  <p className="font-bold text-navy-900">{a.label}</p>
                  <p className="text-slate-600">{a.flat_no}, {a.street_address}</p>
                  <p className="text-xs text-slate-500">{a.area} — {a.pincode}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch(`/customer/addresses/${a.id}`, { method: "DELETE" });
                  loadData();
                }}
                className="text-slate-400 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "profile" && (
        <form onSubmit={handleProfileSave} className="mt-6 max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-card">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <UserIcon className="h-4 w-4 text-gold-600" />
            <span>Account Details ({user.phone})</span>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-900">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-900">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          {profileMsg && <p className="text-xs font-semibold text-emerald-700">{profileMsg}</p>}
          <button type="submit" className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white">
            Save Changes
          </button>
        </form>
      )}

      {tab === "support" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleSupportSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-card">
            <h2 className="font-display text-lg font-bold text-navy-900">Open a Support Ticket</h2>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <textarea
              rows={3}
              required
              value={supportMsg}
              onChange={(e) => setSupportMsg(e.target.value)}
              placeholder="Describe your question or warranty inquiry..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            <button type="submit" className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white">
              Submit Request
            </button>
          </form>

          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="rounded-2xl bg-white p-4 shadow-card">
                <div className="flex justify-between">
                  <span className="text-sm font-bold text-navy-900">{t.subject}</span>
                  <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-semibold uppercase text-gold-600">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{t.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
