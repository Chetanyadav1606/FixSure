"use client";

import React, { useEffect, useState } from "react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Booking, City } from "@/lib/types";

interface Overview {
  total_bookings: number;
  pending_assignments: number;
  completed_bookings: number;
  total_revenue_inr: number;
  total_customers: number;
  active_technicians: number;
  open_support_requests: number;
}

interface TechnicianRow {
  id: number;
  user_id: number;
  name: string;
  phone: string;
  employee_code: string;
  city_name: string;
  specialties: string;
  completed_jobs_count: number;
}

interface AuditItem {
  id: number;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  created_at: string;
}

export default function AdminDashboardPage() {
  const { user, authLoading, setAuthModalOpen, siteConfig } = useFixSure();
  const [tab, setTab] = useState<"bookings" | "technicians" | "pincodes" | "settings" | "audit">("bookings");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [techs, setTechs] = useState<TechnicianRow[]>([]);
  const [pincodes, setPincodes] = useState<Array<{ id: number; pincode: string; area_name: string; city_name: string }>>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [audits, setAudits] = useState<AuditItem[]>([]);

  // Forms
  const [newPin, setNewPin] = useState("");
  const [newPinArea, setNewPinArea] = useState("");
  const [newPinCityId, setNewPinCityId] = useState<number>(1);
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAdminData = () => {
    apiFetch<Overview>("/admin/overview").then(setOverview).catch(() => {});
    apiFetch<Booking[]>("/admin/bookings").then(setBookings).catch(() => {});
    apiFetch<TechnicianRow[]>("/admin/technicians").then(setTechs).catch(() => {});
    apiFetch<Array<{ id: number; pincode: string; area_name: string; city_name: string }>>("/admin/pincodes")
      .then(setPincodes)
      .catch(() => {});
    apiFetch<City[]>("/locations/cities").then((c) => {
      setCities(c);
      if (c[0]) setNewPinCityId(c[0].id);
    }).catch(() => {});
    apiFetch<AuditItem[]>("/admin/audit-logs").then(setAudits).catch(() => {});
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadAdminData();
    }
  }, [user]);

  useEffect(() => {
    if (siteConfig?.company) {
      setCompanyPhone(siteConfig.company.support_phone || "");
      setCompanyEmail(siteConfig.company.support_email || "");
      setCompanyAddress(siteConfig.company.office_address || "");
    }
  }, [siteConfig]);

  if (authLoading) return <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500">Loading...</div>;

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl bg-white p-8 shadow-card">
          <h1 className="font-display text-2xl font-bold text-navy-900">Admin Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with an authorized FixSure administrator mobile number to manage operations.
          </p>
          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="mt-5 h-11 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white"
            >
              Admin Login
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleAssignTech = async (bookingId: number, techUserId: number) => {
    if (!techUserId) return;
    await apiFetch(`/admin/bookings/${bookingId}/assign`, {
      method: "POST",
      body: JSON.stringify({ technician_user_id: techUserId }),
    });
    setStatusMsg("Technician assigned successfully.");
    loadAdminData();
  };

  const handleAddPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/pincodes", {
      method: "POST",
      body: JSON.stringify({ city_id: newPinCityId, pincode: newPin, area_name: newPinArea }),
    });
    setNewPin("");
    setNewPinArea("");
    setStatusMsg("Pincode added.");
    loadAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({
        key: "company",
        value_json: {
          ...(siteConfig?.company || {}),
          support_phone: companyPhone,
          support_email: companyEmail,
          office_address: companyAddress,
        },
      }),
    });
    setStatusMsg("Website configuration updated.");
    loadAdminData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-navy-900 p-6 text-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">Operations Console</p>
        <h1 className="mt-1 font-display text-2xl font-bold">FixSure Admin Dashboard</h1>
      </div>

      {overview && (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Bookings", val: overview.total_bookings },
            { label: "Pending Assignment", val: overview.pending_assignments },
            { label: "Completed Jobs", val: overview.completed_bookings },
            { label: "Gross Value", val: formatINR(overview.total_revenue_inr) },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{k.label}</p>
              <p className="tabular-inr mt-1 font-display text-2xl font-bold text-navy-900">{k.val}</p>
            </div>
          ))}
        </div>
      )}

      {statusMsg && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {statusMsg}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "bookings", label: "Bookings & Dispatch" },
          { id: "technicians", label: "Technicians" },
          { id: "pincodes", label: "Serviceable Pincodes" },
          { id: "settings", label: "Website Configuration" },
          { id: "audit", label: "Audit Logs" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              tab === t.id ? "bg-navy-900 text-white" : "border border-slate-200 bg-white text-navy-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "bookings" && (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 shadow-card lg:flex-row lg:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-navy-900">{b.booking_code}</span>
                  <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-navy-900">
                    {b.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-700">
                  {b.device_model_name} · {b.customer_name || b.customer_phone} · {b.city_name} ({b.pincode})
                </p>
                <p className="text-xs text-slate-500">
                  Slot: {b.repair_date} {b.repair_time_label} · Total: {formatINR(b.total_inr)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  defaultValue=""
                  onChange={(e) => handleAssignTech(b.id, Number(e.target.value))}
                  className="h-10 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-navy-900"
                >
                  <option value="" disabled>
                    {b.technician_name ? `Assigned: ${b.technician_name}` : "Assign Technician..."}
                  </option>
                  {techs.map((t) => (
                    <option key={t.user_id} value={t.user_id}>
                      {t.name} ({t.city_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "technicians" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {techs.map((t) => (
            <div key={t.id} className="rounded-2xl bg-white p-5 shadow-card">
              <p className="text-xs font-semibold text-gold-600">{t.employee_code}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-navy-900">{t.name}</h3>
              <p className="text-xs text-slate-600">{t.phone} · {t.city_name}</p>
              <p className="mt-2 text-xs text-slate-500">{t.specialties}</p>
              <p className="mt-3 text-xs font-bold text-royal-700">
                Completed Jobs: {t.completed_jobs_count}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "pincodes" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddPincode} className="space-y-3 rounded-2xl bg-white p-5 shadow-card lg:col-span-4">
            <h2 className="font-display text-base font-bold text-navy-900">Add Serviceable Pincode</h2>
            <select
              value={newPinCityId}
              onChange={(e) => setNewPinCityId(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit Pincode"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <input
              type="text"
              required
              value={newPinArea}
              onChange={(e) => setNewPinArea(e.target.value)}
              placeholder="Area Name"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <button type="submit" className="h-10 w-full rounded-xl bg-navy-900 text-xs font-semibold text-white">
              Add Pincode
            </button>
          </form>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-8">
            {pincodes.map((p) => (
              <div key={p.id} className="rounded-xl bg-white p-3.5 shadow-card">
                <p className="font-mono text-sm font-bold text-navy-900">{p.pincode}</p>
                <p className="text-xs text-slate-600">{p.area_name}, {p.city_name}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "settings" && (
        <form onSubmit={handleSaveSettings} className="mt-6 max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-navy-900">Configurable Business Information</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-900">Support Phone</label>
            <input
              type="text"
              value={companyPhone}
              onChange={(e) => setCompanyPhone(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-900">Support Email</label>
            <input
              type="text"
              value={companyEmail}
              onChange={(e) => setCompanyEmail(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-navy-900">Office / Service Hub Address</label>
            <input
              type="text"
              value={companyAddress}
              onChange={(e) => setCompanyAddress(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
          </div>
          <button type="submit" className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white">
            Save Configuration
          </button>
        </form>
      )}

      {tab === "audit" && (
        <div className="mt-6 space-y-2">
          {audits.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-xs shadow-card">
              <div>
                <span className="font-bold uppercase text-navy-900">{a.action}</span>
                <span className="ml-2 text-slate-600">{a.entity_type}: {a.entity_id}</span>
              </div>
              <span className="text-slate-400">{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
