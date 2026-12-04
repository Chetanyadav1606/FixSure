"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Tag,
  Trash2,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { Booking, PincodeCheck, SavedAddress, Slot } from "@/lib/types";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartSubtotal,
    removeIssueFromCart,
    clearCart,
    cities,
    selectedCity,
    setSelectedCity,
    user,
    openAuthWithCallback,
  } = useFixSure();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [flatNo, setFlatNo] = useState("");
  const [buildingName, setBuildingName] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [area, setArea] = useState("");
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<PincodeCheck | null>(null);
  const [pincodeChecking, setPincodeChecking] = useState(false);

  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null);
  const [serviceMode, setServiceMode] = useState<"doorstep" | "pickup">("doorstep");
  const [customerNotes, setCustomerNotes] = useState("");

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.email && !customerEmail) setCustomerEmail(user.email);
  }, [user, customerName, customerEmail]);

  const applySavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setFlatNo(addr.flat_no);
    setBuildingName(addr.building_name || "");
    setStreetAddress(addr.street_address);
    setLandmark(addr.landmark || "");
    setArea(addr.area);
    handleCheckPincode(addr.pincode);
  };

  useEffect(() => {
    if (!user) {
      setSavedAddresses([]);
      setSelectedAddressId(null);
      return;
    }
    apiFetch<SavedAddress[]>("/customer/addresses")
      .then((list) => {
        setSavedAddresses(list);
      })
      .catch(() => setSavedAddresses([]));
  }, [user]);

  const activeCityId = pincodeResult?.serviceable && pincodeResult.city_id
    ? pincodeResult.city_id
    : selectedCity?.id;

  useEffect(() => {
    if (!activeCityId) return;
    apiFetch<Slot[]>(`/locations/slots?city_id=${activeCityId}`)
      .then((list) => {
        setSlots(list);
        if (list.length > 0 && !list.some((s) => s.id === selectedSlotId)) {
          setSelectedSlotId(list[0].id);
        }
      })
      .catch(() => setSlots([]));
  }, [activeCityId, selectedSlotId]);

  const handleCheckPincode = async (pinValue: string) => {
    const clean = pinValue.replace(/\D/g, "").slice(0, 6);
    setPincode(clean);
    if (clean.length !== 6) {
      setPincodeResult(null);
      return;
    }
    setPincodeChecking(true);
    try {
      const res = await apiFetch<PincodeCheck>(`/locations/pincodes/${clean}/check`);
      setPincodeResult(res);
      if (res.serviceable) {
        if (res.area_name && !area) setArea(res.area_name);
        const matchedCity = cities.find((c) => c.id === res.city_id);
        if (matchedCity) setSelectedCity(matchedCity);
      }
    } catch {
      setPincodeResult(null);
    } finally {
      setPincodeChecking(false);
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError(null);
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch<{ valid: boolean; code: string; discount_inr: number | string; message: string }>(
        "/bookings/validate-coupon",
        {
          method: "POST",
          body: JSON.stringify({ code: couponInput.trim(), subtotal_inr: cartSubtotal }),
        }
      );
      if (!res.valid) {
        setAppliedCoupon(null);
        setCouponError(res.message);
      } else {
        setAppliedCoupon({
          code: res.code,
          discount: Number(res.discount_inr),
          message: res.message,
        });
      }
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : "Coupon check failed.");
    }
  };

  const discountAmount = appliedCoupon?.discount || 0;
  const finalTotal = Math.max(cartSubtotal - discountAmount, 0);

  const slotsByDate = useMemo(() => {
    const groups: Record<string, Slot[]> = {};
    slots.forEach((s) => {
      if (!groups[s.slot_date]) groups[s.slot_date] = [];
      groups[s.slot_date].push(s);
    });
    return Object.entries(groups).slice(0, 4);
  }, [slots]);

  const submitBooking = async () => {
    setSubmitError(null);
    if (!cart.deviceModel || cart.items.length === 0) return;
    if (!pincodeResult?.serviceable || !activeCityId) {
      setSubmitError("Please enter a serviceable 6-digit pincode (e.g., 400050 for Mumbai).");
      return;
    }
    if (!selectedSlotId) {
      setSubmitError("Please select an appointment slot.");
      return;
    }

    const cityObj = cities.find((c) => c.id === activeCityId);
    const idempotencyKey = `fs-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    setSubmitting(true);
    try {
      const created = await apiFetch<Booking>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          idempotency_key: idempotencyKey,
          device_model_id: cart.deviceModel.id,
          issue_ids: cart.items.map((i) => i.issue_id),
          city_id: activeCityId,
          slot_id: selectedSlotId,
          service_mode: serviceMode,
          payment_method: "pay_after_service",
          coupon_code: appliedCoupon?.code || null,
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim() || null,
          address: {
            label: "Home",
            flat_no: flatNo.trim(),
            building_name: buildingName.trim() || null,
            street_address: streetAddress.trim(),
            landmark: landmark.trim() || null,
            area: area.trim() || pincodeResult.area_name || "Local Area",
            city_id: activeCityId,
            pincode: pincode,
            state: cityObj?.state || "Maharashtra",
            is_default: true,
          },
          save_address: true,
          customer_notes: customerNotes.trim() || null,
        }),
      });
      clearCart();
      router.push(`/booking/${created.booking_code}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not complete booking.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthWithCallback(() => {
        // User just verified OTP; they can now click Confirm Booking
      });
      return;
    }
    submitBooking();
  };

  if (!cart.deviceModel || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl bg-white p-10 shadow-card">
          <h1 className="font-display text-2xl font-bold text-navy-900">Your Repair Cart is Empty</h1>
          <p className="mt-2 text-sm text-slate-600">
            Select your device and repair service first to schedule a doorstep appointment.
          </p>
          <Link
            href="/repair/mobile-repair"
            className="mt-6 inline-flex h-11 items-center rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white hover:bg-royal-700"
          >
            Browse Devices
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="rounded-3xl bg-[#050D1A] p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Doorstep Checkout
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              Complete Your Repair Booking
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Device: <strong className="text-white">{cart.deviceModel.name}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            {[
              { label: "1. Account", done: Boolean(user) },
              { label: "2. Pincode & Address", done: Boolean(pincodeResult?.serviceable && flatNo && streetAddress) },
              { label: "3. Time Slot", done: Boolean(selectedSlotId) },
              { label: "4. Confirm", done: false },
            ].map((st) => (
              <span
                key={st.label}
                className={`rounded-full border px-3 py-1 ${
                  st.done
                    ? "border-gold-500 bg-gold-500/20 text-gold-300"
                    : "border-white/15 bg-white/5 text-slate-300"
                }`}
              >
                {st.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Step 1: Account Verification */}
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">Step 1</p>
                <h2 className="font-display text-lg font-bold text-navy-900">Account & Contact</h2>
              </div>
              {user ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified ({user.email ? `${user.email} · ` : ""}{user.phone})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openAuthWithCallback(() => {})}
                  className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-royal-700"
                >
                  Sign In / Create Account
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Email (for receipt)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Address & Pincode Validation */}
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">Step 2</p>
            <h2 className="font-display text-lg font-bold text-navy-900">Service Address & Pincode</h2>

            {savedAddresses.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  Saved Addresses (Click to autofill)
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => applySavedAddress(addr)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                          isSelected
                            ? "border-gold-500 bg-gold-50/50 ring-1 ring-gold-500"
                            : "border-slate-200 bg-slate-50/50 hover:border-navy-900"
                        }`}
                      >
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                        <div className="min-w-0 text-xs">
                          <p className="font-bold text-navy-900">{addr.label}</p>
                          <p className="truncate text-slate-600">
                            {addr.flat_no}, {addr.street_address}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {addr.area} — {addr.pincode}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">
                  6-Digit Pincode *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handleCheckPincode(e.target.value)}
                    placeholder="e.g. 400050"
                    className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                  />
                  {pincodeChecking && (
                    <span className="absolute right-3 top-3 text-xs text-slate-400">Checking...</span>
                  )}
                </div>
                {pincodeResult && (
                  <p
                    className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${
                      pincodeResult.serviceable ? "text-emerald-700" : "text-red-700"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>{pincodeResult.message}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Area / Locality *</label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Bandra West"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Flat / House No. *</label>
                <input
                  type="text"
                  required
                  value={flatNo}
                  onChange={(e) => setFlatNo(e.target.value)}
                  placeholder="e.g. 402"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Building / Society</label>
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  placeholder="Optional"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-navy-900">Street Address *</label>
                <input
                  type="text"
                  required
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Road / Street name"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-navy-900">Landmark (Optional)</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near landmark"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Service Mode & Appointment Slot */}
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">Step 3</p>
            <h2 className="font-display text-lg font-bold text-navy-900">Service Mode & Time Slot</h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { id: "doorstep", title: "Doorstep Repair", sub: "Technician repairs at your location" },
                { id: "pickup", title: "Pick & Drop", sub: "Recommended for board/complex work" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setServiceMode(m.id as "doorstep" | "pickup")}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    serviceMode === m.id
                      ? "border-gold-500 bg-gold-100/60"
                      : "border-slate-200 hover:bg-ivory"
                  }`}
                >
                  <div className="text-sm font-bold text-navy-900">{m.title}</div>
                  <div className="mt-0.5 text-xs text-slate-600">{m.sub}</div>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4">
              {slotsByDate.map(([dateStr, daySlots]) => (
                <div key={dateStr}>
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                    <Calendar className="h-3.5 w-3.5 text-gold-600" />
                    <span>{dateStr}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {daySlots.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSlotId(s.id)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          selectedSlotId === s.id
                            ? "border-navy-900 bg-navy-900 text-white"
                            : "border-slate-200 bg-white text-navy-900 hover:border-gold-500"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <label className="mb-1 block text-xs font-semibold text-navy-900">Notes for Technician (Optional)</label>
              <textarea
                rows={2}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Any specific symptom or entry instructions..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-royal-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl bg-white p-6 shadow-card">
            <h2 className="font-display text-lg font-bold text-navy-900">Order Summary</h2>
            <p className="text-xs text-slate-500">{cart.deviceModel.name}</p>

            <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4">
              {cart.items.map((i) => (
                <div key={i.issue_id} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700">{i.issue_name}</span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-inr font-semibold text-navy-900">
                      {formatINR(i.sale_price_inr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeIssueFromCart(i.issue_id)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon */}
            <div className="mt-4">
              <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-navy-900">
                <Tag className="h-3.5 w-3.5 text-gold-600" />
                <span>Promo Code</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try FIXSURE200"
                  className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-xs uppercase focus:border-royal-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="h-10 rounded-xl border border-navy-900 px-3.5 text-xs font-semibold text-navy-900 hover:bg-navy-900 hover:text-white"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && (
                <p className="mt-1.5 text-xs font-medium text-emerald-700">{appliedCoupon.message}</p>
              )}
              {couponError && (
                <p className="mt-1.5 text-xs font-medium text-red-700">{couponError}</p>
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-inr">{formatINR(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-inr">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2 font-display text-lg font-bold text-navy-900">
                <span>Total Payable</span>
                <span className="tabular-inr">{formatINR(finalTotal)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-ivory p-3 text-xs text-slate-700">
              <div className="flex items-center gap-2 font-semibold text-navy-900">
                <ShieldCheck className="h-4 w-4 text-gold-600" />
                <span>Pay after Service</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                No advance payment required. Settle after verifying your repaired device.
              </p>
            </div>

            {submitError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-navy-950 transition hover:bg-gold-400 disabled:opacity-50"
            >
              {!user
                ? "Verify Mobile & Confirm"
                : submitting
                ? "Confirming Booking..."
                : "Confirm Doorstep Booking"}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
