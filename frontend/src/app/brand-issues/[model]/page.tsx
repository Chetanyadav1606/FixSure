"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Info,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { DeviceIssuePrice, DeviceModel } from "@/lib/types";

export default function ModelIssuesPage() {
  const params = useParams<{ model: string }>();
  const router = useRouter();
  const {
    selectedCity,
    cart,
    addIssueToCart,
    removeIssueFromCart,
    cartSubtotal,
  } = useFixSure();

  const [model, setModel] = useState<DeviceModel | null>(null);
  const [issues, setIssues] = useState<DeviceIssuePrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [infoIssue, setInfoIssue] = useState<DeviceIssuePrice | null>(null);

  useEffect(() => {
    setLoading(true);
    const qs = selectedCity ? `?city_id=${selectedCity.id}` : "";
    apiFetch<{ model: DeviceModel; issues: DeviceIssuePrice[] }>(
      `/catalog/models/${encodeURIComponent(params.model)}${qs}`
    )
      .then((res) => {
        setModel(res.model);
        setIssues(res.issues);
      })
      .catch(() => setModel(null))
      .finally(() => setLoading(false));
  }, [params.model, selectedCity]);

  const isSelected = (issueId: number) =>
    cart.deviceModel?.id === model?.id && cart.items.some((i) => i.issue_id === issueId);

  const activeCartItems = cart.deviceModel?.id === model?.id ? cart.items : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/" className="hover:text-navy-900">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {model?.brand_slug && (
          <>
            <Link href={`/repair-brand/${model.brand_slug}`} className="hover:text-navy-900">
              {model.brand_name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="text-navy-900">{model?.name || params.model}</span>
      </nav>

      {/* Header Banner — Hardware Configurator Style */}
      <div className="relative mt-5 overflow-hidden rounded-3xl bg-[#050D1A] p-6 text-white shadow-2xl sm:p-9">
        <div className="bg-arch-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-400">
              Hardware Repair Configurator {selectedCity ? `· ${selectedCity.name}` : ""}
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-bold sm:text-4xl">
              {model ? model.name : "Loading Device..."}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-300">
              Select one or more precision repair modules below. Pricing is locked in INR with no login required until checkout.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-gold-500/30 bg-white/[0.04] px-4 py-3 backdrop-blur-md">
            <ShieldCheck className="h-6 w-6 text-gold-400" />
            <div className="text-xs">
              <p className="font-bold text-white">Pay After Service</p>
              <p className="text-slate-300">Verify before paying</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: 2-Col Issues + Sticky Price Summary */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
              ))}
            </div>
          ) : !model ? (
            <div className="rounded-2xl bg-white p-10 text-center shadow-card">
              <p className="font-display text-lg font-bold text-navy-900">Device Not Found</p>
              <Link href="/repair/mobile-repair" className="mt-3 inline-block text-sm font-semibold text-royal-700">
                Browse all devices →
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {issues.map((item) => {
                const selected = isSelected(item.issue_id);
                return (
                  <div
                    key={item.price_id}
                    className={`flex flex-col justify-between rounded-2xl bg-white p-5 transition ${
                      selected
                        ? "border-2 border-gold-500 shadow-card-hover"
                        : "shadow-card hover:shadow-card-hover"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-navy-900">
                          {item.issue_name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setInfoIssue(item)}
                          className="rounded-full p-1 text-slate-400 hover:bg-ivory hover:text-navy-900"
                          aria-label={`Details for ${item.issue_name}`}
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex flex-wrap items-baseline gap-2">
                        <span className="tabular-inr font-display text-xl font-bold text-navy-900">
                          {formatINR(item.sale_price_inr)}
                        </span>
                        {item.discount_percent > 0 && (
                          <>
                            <span className="tabular-inr text-xs text-slate-400 line-through">
                              {formatINR(item.mrp_inr)}
                            </span>
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
                              {item.discount_percent}% OFF
                            </span>
                          </>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-2.5 py-1">
                          <Clock className="h-3 w-3 text-gold-600" />
                          ~{item.estimated_duration_mins} mins
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-2.5 py-1">
                          <ShieldCheck className="h-3 w-3 text-gold-600" />
                          {item.warranty_days}-day warranty
                        </span>
                        {item.pickup_available && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-gold-100/70 px-2.5 py-1 text-navy-900">
                            <Truck className="h-3 w-3 text-gold-600" />
                            Pick & Drop Available
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-5">
                      {selected ? (
                        <button
                          type="button"
                          onClick={() => removeIssueFromCart(item.issue_id)}
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-gold-500 bg-gold-100/60 text-xs font-bold text-navy-900 transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Check className="h-4 w-4 text-gold-600" />
                          <span>Added (Click to Remove)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => model && addIssueToCart(model, item)}
                          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-navy-900 text-xs font-semibold text-white transition hover:bg-royal-700"
                        >
                          <Plus className="h-4 w-4 text-gold-400" />
                          <span>Add Service</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Sticky Price Summary */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="font-display text-lg font-bold text-navy-900">
                Price Summary
              </h2>
              <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-navy-900">
                {activeCartItems.length} Selected
              </span>
            </div>

            {activeCartItems.length === 0 ? (
              <div className="py-10 text-center">
                <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-medium text-slate-500">
                  No services selected yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Add one or more repair services to see your itemized estimate.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {activeCartItems.map((ci) => (
                  <div
                    key={ci.issue_id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-ivory px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-navy-900">
                        {ci.issue_name}
                      </p>
                      <p className="tabular-inr text-xs font-bold text-royal-700">
                        {formatINR(ci.sale_price_inr)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeIssueFromCart(ci.issue_id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-red-600"
                      aria-label={`Remove ${ci.issue_name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <div className="border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-600">Estimated Total</span>
                    <span className="tabular-inr font-display text-xl font-bold text-navy-900">
                      {formatINR(cartSubtotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/checkout")}
                  className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold-500 text-sm font-bold text-navy-950 transition hover:bg-gold-400"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold-600" />
                <span>Pay after Service available</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold-600" />
                <span>Upfront pricing with zero hidden fees</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Issue Scope Info Modal */}
      {infoIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                  Service Scope
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-navy-900">
                  {infoIssue.issue_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoIssue(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {infoIssue.description || "Precision service performed by a FixSure technician."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-ivory p-3.5 text-xs">
              <div>
                <span className="text-slate-500">Est. Time</span>
                <p className="font-semibold text-navy-900">~{infoIssue.estimated_duration_mins} mins</p>
              </div>
              <div>
                <span className="text-slate-500">Service Warranty</span>
                <p className="font-semibold text-navy-900">{infoIssue.warranty_days} Days</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Checkout Bar */}
      {activeCartItems.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">{activeCartItems.length} service(s)</p>
              <p className="tabular-inr font-display text-lg font-bold text-navy-900">
                {formatINR(cartSubtotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push("/checkout")}
              className="flex h-11 items-center gap-2 rounded-xl bg-gold-500 px-5 text-sm font-bold text-navy-950"
            >
              <span>Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
