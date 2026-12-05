"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Edit3,
  LifeBuoy,
  Lock,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Booking, CustomerDevice, SavedAddress, User, WarrantyItem } from "@/lib/types";

type DashboardTab = "bookings" | "addresses" | "devices" | "warranties" | "profile" | "support";

const VALID_TABS: DashboardTab[] = ["bookings", "addresses", "devices", "warranties", "profile", "support"];

interface TicketMsg {
  id: number;
  sender_role: string;
  body: string;
  attachment_url?: string | null;
  created_at: string;
}

interface SupportTicket {
  id: number;
  ticket_code: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  created_at: string;
  messages: TicketMsg[];
}

const EMPTY_ADDRESS_FORM = {
  label: "Home",
  flat_no: "",
  building_name: "",
  street_address: "",
  landmark: "",
  area: "",
  city_id: 1,
  pincode: "",
  state: "Maharashtra",
  is_default: true,
};

const EMPTY_DEVICE_FORM = {
  brand_name: "",
  model_name: "",
  nickname: "",
  serial_last4: "",
};

function getInitials(name?: string | null, phone?: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  return phone ? phone.slice(-2) : "FS";
}

function getFirstName(name?: string | null, phone?: string | null): string {
  if (name && name.trim()) {
    return name.trim().split(/\s+/)[0];
  }
  return phone || "Customer";
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, setAuthModalOpen, refreshUser, completeAuth, cities, selectedCity } = useFixSure();

  const initialTab = useMemo<DashboardTab>(() => {
    const param = searchParams.get("tab") as DashboardTab | null;
    return param && VALID_TABS.includes(param) ? param : "bookings";
  }, [searchParams]);

  const [tab, setTab] = useState<DashboardTab>(initialTab);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [devices, setDevices] = useState<CustomerDevice[]>([]);
  const [warranties, setWarranties] = useState<WarrantyItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  // Profile state
  const [name, setName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Email update via OTP state
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailStep, setEmailStep] = useState<"idle" | "otp_sent">("idle");
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  // Address add/edit state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);
  const [addressErr, setAddressErr] = useState<string | null>(null);

  // Device add state
  const [showDeviceForm, setShowDeviceForm] = useState(false);
  const [deviceForm, setDeviceForm] = useState(EMPTY_DEVICE_FORM);
  const [deviceErr, setDeviceErr] = useState<string | null>(null);

  // Support state
  const [ticketCategory, setTicketCategory] = useState("General support");
  const [ticketPriority, setTicketPriority] = useState("normal");
  const [ticketBookingCode, setTicketBookingCode] = useState("");
  const [subject, setSubject] = useState("");
  const [supportMsg, setSupportMsg] = useState("");
  const [supportSent, setSupportSent] = useState<string | null>(null);
  const [ticketReplyMap, setTicketReplyMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const param = searchParams.get("tab") as DashboardTab | null;
    if (param && VALID_TABS.includes(param)) {
      setTab(param);
    }
  }, [searchParams]);

  const switchTab = (next: DashboardTab) => {
    setTab(next);
    router.replace(`/dashboard?tab=${next}`, { scroll: false });
  };

  const loadData = useCallback(() => {
    apiFetch<Booking[]>("/bookings/mine").then(setBookings).catch(() => {});
    apiFetch<SavedAddress[]>("/customer/addresses").then(setAddresses).catch(() => {});
    apiFetch<CustomerDevice[]>("/customer/devices").then(setDevices).catch(() => {});
    apiFetch<WarrantyItem[]>("/customer/warranties").then(setWarranties).catch(() => {});
    apiFetch<SupportTicket[]>("/support/tickets").then(setTickets).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhoneInput((user.phone || "").replace(/^\+91/, ""));
    loadData();
  }, [user, loadData]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">
        Loading your FixSure dashboard...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
            <UserIcon className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">
            Sign In to Your FixSure Account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Track doorstep repairs, manage saved devices &amp; addresses, and view repair warranties.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="mt-6 h-11 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-royal-700"
          >
            Login / Create Account
          </button>
        </div>
      </div>
    );
  }

  const upcomingBookings = bookings.filter((b) => !["completed", "cancelled"].includes(b.status));
  const pastBookings = bookings.filter((b) => ["completed", "cancelled"].includes(b.status));
  const activeWarrantiesCount = warranties.filter((w) => w.is_active).length;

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
    setProfileErr(null);
    try {
      await apiFetch("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), phone: phoneInput.trim() }),
      });
      await refreshUser();
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Could not update profile.");
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErr(null);
    setEmailMsg(null);
    setEmailBusy(true);
    try {
      const res = await apiFetch<{ message: string; email: string }>("/auth/email/request-change", {
        method: "POST",
        body: JSON.stringify({ new_email: newEmail.trim() }),
      });
      setEmailStep("otp_sent");
      setEmailMsg(`Verification code sent to ${res.email}.`);
    } catch (err) {
      setEmailErr(err instanceof Error ? err.message : "Could not send verification code.");
    } finally {
      setEmailBusy(false);
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailErr(null);
    setEmailMsg(null);
    setEmailBusy(true);
    try {
      await apiFetch("/auth/email/verify-change", {
        method: "POST",
        body: JSON.stringify({ new_email: newEmail.trim(), otp: emailOtp.trim() }),
      });
      await refreshUser();
      setEmailStep("idle");
      setNewEmail("");
      setEmailOtp("");
      setEmailMsg("Email address updated and verified.");
    } catch (err) {
      setEmailErr(err instanceof Error ? err.message : "Invalid verification code.");
    } finally {
      setEmailBusy(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setPwMsg(null);
    if (newPassword !== confirmNewPassword) {
      setPwErr("New passwords do not match.");
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiFetch<{ message: string; access_token: string }>("/auth/password/change", {
        method: "POST",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmNewPassword,
        }),
      });
      completeAuth(user, res.access_token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPwMsg("Password updated successfully.");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setPwBusy(false);
    }
  };

  const handleAddressSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressErr(null);
    try {
      const payload = {
        ...addressForm,
        city_id: addressForm.city_id || selectedCity?.id || cities[0]?.id || 1,
        building_name: addressForm.building_name || null,
        landmark: addressForm.landmark || null,
      };
      if (editingAddressId) {
        await apiFetch(`/customer/addresses/${editingAddressId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/customer/addresses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddressForm(EMPTY_ADDRESS_FORM);
      loadData();
    } catch (err) {
      setAddressErr(err instanceof Error ? err.message : "Could not save address.");
    }
  };

  const startEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label,
      flat_no: addr.flat_no,
      building_name: addr.building_name || "",
      street_address: addr.street_address,
      landmark: addr.landmark || "",
      area: addr.area,
      city_id: addr.city_id || selectedCity?.id || cities[0]?.id || 1,
      pincode: addr.pincode,
      state: addr.state || "Maharashtra",
      is_default: addr.is_default,
    });
    setShowAddressForm(true);
    setAddressErr(null);
  };

  const handleDeviceSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeviceErr(null);
    try {
      await apiFetch("/customer/devices", {
        method: "POST",
        body: JSON.stringify({
          brand_name: deviceForm.brand_name.trim(),
          model_name: deviceForm.model_name.trim(),
          nickname: deviceForm.nickname.trim() || null,
          serial_last4: deviceForm.serial_last4.trim() || null,
        }),
      });
      setShowDeviceForm(false);
      setDeviceForm(EMPTY_DEVICE_FORM);
      loadData();
    } catch (err) {
      setDeviceErr(err instanceof Error ? err.message : "Could not save device.");
    }
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupportSent(null);
    const created = await apiFetch<SupportTicket>("/support/tickets", {
      method: "POST",
      body: JSON.stringify({
        category: ticketCategory,
        priority: ticketPriority,
        booking_code: ticketBookingCode || null,
        subject: subject.trim(),
        description: supportMsg.trim(),
      }),
    });
    setSubject("");
    setSupportMsg("");
    setTicketBookingCode("");
    setSupportSent(`Ticket ${created.ticket_code} created. Our team will reply shortly.`);
    loadData();
  };

  const handleCustomerTicketReply = async (ticketCode: string) => {
    const body = (ticketReplyMap[ticketCode] || "").trim();
    if (!body) return;
    await apiFetch(`/support/tickets/${ticketCode}/reply`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
    setTicketReplyMap((prev) => ({ ...prev, [ticketCode]: "" }));
    loadData();
  };

  const renderBookingCard = (b: Booking) => (
    <div key={b.id} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="font-display text-lg font-bold text-navy-900">{b.booking_code}</span>
          <span className="ml-3 text-sm font-medium text-slate-600">{b.device_model_name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold uppercase text-navy-900">
            {b.status.replace(/_/g, " ")}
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
            View Receipt &amp; Track →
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
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Personalized Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white shadow-luxury sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-gold-500 font-display text-lg font-bold text-navy-950 shadow-sm">
              {getInitials(user.name, user.phone)}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-400">
                {user.role === "super_admin" ? "Super Admin · Business Owner" : "FixSure Customer Portal"}
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-bold sm:text-3xl">
                Hi, {getFirstName(user.name, user.phone)}
              </h1>
              <p className="mt-0.5 text-xs text-slate-300">
                {user.phone}
                {user.email ? ` · ${user.email}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user.role === "super_admin" && (
              <Link
                href="/management"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-gold-400/50 bg-[#111D30] px-5 text-xs font-bold text-gold-400 transition hover:bg-navy-900"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Control Center
              </Link>
            )}
            <Link
              href="/repair/mobile-repair"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gold-500 px-5 text-xs font-bold text-navy-950 transition hover:bg-gold-400"
            >
              <Wrench className="h-3.5 w-3.5" />
              Book a Repair
            </Link>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-[11px] text-slate-300">Active Bookings</p>
            <p className="mt-1 font-display text-xl font-bold text-white">{upcomingBookings.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-[11px] text-slate-300">Saved Devices</p>
            <p className="mt-1 font-display text-xl font-bold text-white">{devices.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-[11px] text-slate-300">Active Warranties</p>
            <p className="mt-1 font-display text-xl font-bold text-gold-400">{activeWarrantiesCount}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-[11px] text-slate-300">Saved Addresses</p>
            <p className="mt-1 font-display text-xl font-bold text-white">{addresses.length}</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: "bookings", label: `My Bookings (${bookings.length})` },
          { id: "devices", label: `My Devices (${devices.length})` },
          { id: "warranties", label: `My Warranties (${warranties.length})` },
          { id: "addresses", label: `Saved Addresses (${addresses.length})` },
          { id: "profile", label: "My Profile" },
          { id: "support", label: "Help & Support" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTab(t.id as DashboardTab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? "bg-navy-900 text-white shadow-sm"
                : "border border-slate-200 bg-white text-navy-900 hover:border-gold-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Bookings Tab */}
      {tab === "bookings" && (
        <div className="mt-6 space-y-6">
          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-card">
              <Calendar className="mx-auto h-8 w-8 text-gold-500" />
              <h2 className="mt-3 font-display text-lg font-bold text-navy-900">No Repairs Booked Yet</h2>
              <p className="mt-1 text-sm text-slate-600">
                Book a certified FixSure technician to repair your phone, tablet, laptop, or watch at your doorstep.
              </p>
              <Link
                href="/repair/mobile-repair"
                className="mt-5 inline-flex h-10 items-center rounded-xl bg-navy-900 px-5 text-xs font-bold text-white hover:bg-royal-700"
              >
                Book Your First Repair
              </Link>
            </div>
          ) : (
            <>
              {upcomingBookings.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500">
                    Upcoming &amp; Active Repairs ({upcomingBookings.length})
                  </h2>
                  {upcomingBookings.map(renderBookingCard)}
                </div>
              )}
              {pastBookings.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500">
                    Past Repairs ({pastBookings.length})
                  </h2>
                  {pastBookings.map(renderBookingCard)}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Devices Tab */}
      {tab === "devices" && (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy-900">Saved Devices</h2>
            <button
              type="button"
              onClick={() => {
                setShowDeviceForm((v) => !v);
                setDeviceErr(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-royal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Device
            </button>
          </div>

          {showDeviceForm && (
            <form onSubmit={handleDeviceSave} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={deviceForm.brand_name}
                  onChange={(e) => setDeviceForm({ ...deviceForm, brand_name: e.target.value })}
                  placeholder="Brand (e.g., Apple, Samsung)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  value={deviceForm.model_name}
                  onChange={(e) => setDeviceForm({ ...deviceForm, model_name: e.target.value })}
                  placeholder="Model (e.g., iPhone 15 Pro)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  value={deviceForm.nickname}
                  onChange={(e) => setDeviceForm({ ...deviceForm, nickname: e.target.value })}
                  placeholder="Nickname (optional, e.g., Work Phone)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  maxLength={8}
                  value={deviceForm.serial_last4}
                  onChange={(e) => setDeviceForm({ ...deviceForm, serial_last4: e.target.value })}
                  placeholder="Last 4 of IMEI / Serial (optional)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              {deviceErr && <p className="mt-2 text-xs text-red-600">{deviceErr}</p>}
              <div className="mt-4 flex gap-2">
                <button type="submit" className="h-9 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white">
                  Save Device
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeviceForm(false)}
                  className="h-9 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {devices.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-card">
              <Smartphone className="mx-auto h-8 w-8 text-gold-500" />
              <h3 className="mt-3 font-display text-base font-bold text-navy-900">No Saved Devices Yet</h3>
              <p className="mt-1 text-sm text-slate-600">
                Save your devices for faster repair booking and warranty tracking.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {devices.map((d) => (
                <div key={d.id} className="flex items-start justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-card">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ivory text-navy-900">
                      <Smartphone className="h-5 w-5 text-gold-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                        {d.brand_name}
                      </p>
                      <p className="font-display text-base font-bold text-navy-900">{d.model_name}</p>
                      {d.nickname && <p className="text-xs text-slate-500">{d.nickname}</p>}
                      {d.serial_last4 && (
                        <p className="mt-1 text-[11px] text-slate-400">Serial/IMEI: ••••{d.serial_last4}</p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Remove device"
                    onClick={async () => {
                      await apiFetch(`/customer/devices/${d.id}`, { method: "DELETE" });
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
        </div>
      )}

      {/* Warranties Tab */}
      {tab === "warranties" && (
        <div className="mt-6 space-y-4">
          {warranties.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-card">
              <ShieldCheck className="mx-auto h-8 w-8 text-gold-500" />
              <h2 className="mt-3 font-display text-lg font-bold text-navy-900">No Active Warranties Yet</h2>
              <p className="mt-1 text-sm text-slate-600">
                Digital warranty certificates appear here automatically once a FixSure repair is completed.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {warranties.map((w, idx) => (
                <div key={`${w.booking_code}-${idx}`} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">{w.booking_code}</p>
                      <h3 className="mt-0.5 font-display text-base font-bold text-navy-900">
                        {w.device_model_name}
                      </h3>
                      <p className="text-sm text-slate-600">{w.issue_name}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase ${
                        w.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {w.is_active ? "Active" : "Expired"}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>Coverage: {w.warranty_days} days</span>
                    <span>Valid until {w.expires_on}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === "addresses" && (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy-900">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => {
                setEditingAddressId(null);
                setAddressForm(EMPTY_ADDRESS_FORM);
                setShowAddressForm((v) => !v);
                setAddressErr(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white hover:bg-royal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Address
            </button>
          </div>

          {showAddressForm && (
            <form onSubmit={handleAddressSave} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={addressForm.label}
                  onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                  placeholder="Label (Home, Office)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addressForm.flat_no}
                  onChange={(e) => setAddressForm({ ...addressForm, flat_no: e.target.value })}
                  placeholder="Flat / House No."
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  value={addressForm.building_name}
                  onChange={(e) => setAddressForm({ ...addressForm, building_name: e.target.value })}
                  placeholder="Building / Society (optional)"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addressForm.street_address}
                  onChange={(e) => setAddressForm({ ...addressForm, street_address: e.target.value })}
                  placeholder="Street Address"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  value={addressForm.area}
                  onChange={(e) => setAddressForm({ ...addressForm, area: e.target.value })}
                  placeholder="Area / Locality"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={addressForm.pincode}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                  }
                  placeholder="6-digit Pincode"
                  className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              {addressErr && <p className="mt-2 text-xs text-red-600">{addressErr}</p>}
              <div className="mt-4 flex gap-2">
                <button type="submit" className="h-9 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white">
                  {editingAddressId ? "Update Address" : "Save Address"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressForm(false);
                    setEditingAddressId(null);
                  }}
                  className="h-9 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-card">
              <MapPin className="mx-auto h-8 w-8 text-gold-500" />
              <h3 className="mt-3 font-display text-base font-bold text-navy-900">No Saved Addresses</h3>
              <p className="mt-1 text-sm text-slate-600">
                Add your home or office address for one-click doorstep checkout.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((a) => (
                <div key={a.id} className="flex items-start justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-card">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 text-gold-600" />
                    <div className="text-sm">
                      <p className="font-bold text-navy-900">{a.label}</p>
                      <p className="text-slate-600">
                        {a.flat_no}
                        {a.building_name ? `, ${a.building_name}` : ""}, {a.street_address}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.area} — {a.pincode}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Edit address"
                      onClick={() => startEditAddress(a)}
                      className="text-slate-400 hover:text-navy-900"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete address"
                      onClick={async () => {
                        await apiFetch(`/customer/addresses/${a.id}`, { method: "DELETE" });
                        loadData();
                      }}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === "profile" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleProfileSave} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <UserIcon className="h-4 w-4 text-gold-600" />
              <span>Personal Details</span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-900">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-navy-900">Mobile Number (+91)</label>
              <div className="flex overflow-hidden rounded-xl border border-slate-300">
                <span className="flex items-center bg-slate-50 px-3 text-sm font-semibold text-navy-900">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="10-digit mobile number"
                  className="h-10 flex-1 px-3 text-sm outline-none"
                />
              </div>
            </div>
            {profileMsg && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {profileMsg}
              </p>
            )}
            {profileErr && <p className="text-xs font-semibold text-red-600">{profileErr}</p>}
            <button type="submit" className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white hover:bg-royal-700">
              Save Changes
            </button>
          </form>

          <div className="space-y-6">
            <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Mail className="h-4 w-4 text-gold-600" />
                <span>Registered Email ({user.email || "Not set"})</span>
              </div>
              <p className="text-xs text-slate-600">
                Update your email address with a 6-digit verification code sent via Gmail SMTP.
              </p>

              {emailStep === "idle" ? (
                <form onSubmit={handleRequestEmailChange} className="space-y-3">
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="New email address"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  {emailErr && <p className="text-xs font-semibold text-red-600">{emailErr}</p>}
                  {emailMsg && <p className="text-xs font-semibold text-emerald-700">{emailMsg}</p>}
                  <button
                    type="submit"
                    disabled={emailBusy || !newEmail.trim()}
                    className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white hover:bg-royal-700 disabled:opacity-50"
                  >
                    {emailBusy ? "Sending Code..." : "Send Verification Code"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyEmailChange} className="space-y-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit email OTP"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm tracking-widest"
                  />
                  {emailErr && <p className="text-xs font-semibold text-red-600">{emailErr}</p>}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={emailBusy || emailOtp.length < 6}
                      className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {emailBusy ? "Verifying..." : "Verify & Update"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailStep("idle");
                        setEmailOtp("");
                        setEmailErr(null);
                      }}
                      className="h-10 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3 rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Lock className="h-4 w-4 text-gold-600" />
                <span>Change Password</span>
              </div>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (8+ chars, upper, lower, number)"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
              <input
                type="password"
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
              {pwErr && <p className="text-xs font-semibold text-red-600">{pwErr}</p>}
              {pwMsg && <p className="text-xs font-semibold text-emerald-700">{pwMsg}</p>}
              <button
                type="submit"
                disabled={pwBusy}
                className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white hover:bg-royal-700 disabled:opacity-50"
              >
                {pwBusy ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Support Tab */}
      {tab === "support" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleSupportSubmit} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-5 w-5 text-gold-600" />
              <h2 className="font-display text-lg font-bold text-navy-900">Open a Support Ticket</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
              >
                {[
                  "General support",
                  "Booking assistance",
                  "Repair status",
                  "Warranty claim",
                  "Payment issue",
                  "Cancellation request",
                  "Complaint",
                  "Technical issue",
                  "Other",
                ].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={ticketPriority}
                onChange={(e) => setTicketPriority(e.target.value)}
                className="h-10 rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="low">Low Priority</option>
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            {bookings.length > 0 && (
              <select
                value={ticketBookingCode}
                onChange={(e) => setTicketBookingCode(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="">Link a Repair Booking (Optional)</option>
                {bookings.map((b) => (
                  <option key={b.booking_code} value={b.booking_code}>
                    {b.booking_code} — {b.device_model_name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
            />
            <textarea
              rows={3}
              required
              minLength={10}
              value={supportMsg}
              onChange={(e) => setSupportMsg(e.target.value)}
              placeholder="Describe your issue (at least 10 characters)..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
            {supportSent && (
              <p className="text-xs font-semibold text-emerald-700">{supportSent}</p>
            )}
            <button type="submit" className="h-10 rounded-xl bg-navy-900 px-5 text-xs font-semibold text-white hover:bg-royal-700">
              Submit Ticket
            </button>
          </form>

          <div className="space-y-3">
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-card">
                <p className="text-sm text-slate-600">No support tickets submitted yet.</p>
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="space-y-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-gold-600">{t.ticket_code}</span>
                      <span className="ml-2 text-xs text-slate-400">{t.category}</span>
                      <h3 className="text-sm font-bold text-navy-900">{t.subject}</h3>
                    </div>
                    <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-semibold uppercase text-navy-900">
                      {t.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="space-y-2 border-t border-slate-100 pt-2 text-xs">
                    {(t.messages || []).map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-2.5 ${
                          m.sender_role === "super_admin"
                            ? "border border-gold-400/40 bg-ivory text-navy-900"
                            : "bg-slate-50 text-slate-700"
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          {m.sender_role === "super_admin" ? "FixSure Support" : "You"}
                        </p>
                        <p className="mt-0.5">{m.body}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ticketReplyMap[t.ticket_code] || ""}
                      onChange={(e) =>
                        setTicketReplyMap((prev) => ({ ...prev, [t.ticket_code]: e.target.value }))
                      }
                      placeholder="Write a reply..."
                      className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleCustomerTicketReply(t.ticket_code)}
                      className="h-9 rounded-xl bg-navy-900 px-4 text-xs font-semibold text-white"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">
          Loading your FixSure dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
