"use client";

import React, { useState } from "react";
import { ArrowRight, ShieldCheck, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { User } from "@/lib/types";

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, completeAuth } = useFixSure();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; phone: string; dev_otp?: string }>(
        "/auth/otp/request",
        {
          method: "POST",
          body: JSON.stringify({ phone }),
        }
      );
      setDevOtpHint(res.dev_otp || null);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: User; access_token: string }>("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp }),
      });
      setStep("phone");
      setOtp("");
      setDevOtpHint(null);
      completeAuth(res.user, res.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 p-4 backdrop-blur-sm">
      <div className="relative grid w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl md:grid-cols-5">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute right-4 top-4 z-10 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
          aria-label="Close login modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left Navy Brand Panel */}
        <div className="flex flex-col justify-between bg-navy-900 p-6 text-white md:col-span-2">
          <div>
            <img
              src="/brand/fixsure-emblem.svg"
              alt="FixSure Emblem"
              className="h-12 w-12"
            />
            <h3 className="mt-4 font-display text-xl font-bold leading-snug">
              Doorstep Care, Verified & Secure.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Sign in with your mobile number to confirm appointments, track repairs, and manage warranties.
            </p>
          </div>
          <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>Pay after Service</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>Upfront INR Pricing</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 md:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
            Quick Verification
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
            {step === "phone" ? "Login / Sign Up" : "Enter Verification Code"}
          </h2>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {step === "phone" ? (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-900">
                  Mobile Number
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-3 focus-within:border-royal-700">
                  <span className="border-r border-slate-200 pr-2.5 text-sm font-semibold text-navy-900">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    pattern="[0-9]{10}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-digit mobile number"
                    className="h-11 w-full bg-transparent px-3 text-sm text-navy-900 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || phone.length !== 10}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 text-sm font-semibold text-white transition hover:bg-royal-700 disabled:opacity-50"
              >
                <span>{loading ? "Sending OTP..." : "Continue"}</span>
                <ArrowRight className="h-4 w-4 text-gold-400" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <p className="text-xs text-slate-500">
                Enter the 6-digit code sent to <strong className="text-navy-900">+91 {phone}</strong>
              </p>
              {devOtpHint && (
                <div className="rounded-xl border border-gold-500/40 bg-gold-100/70 px-3.5 py-2 text-xs text-navy-900">
                  Development OTP: <strong className="font-mono text-sm">{devOtpHint}</strong>
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-900">
                  6-Digit OTP
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 font-mono text-base tracking-widest text-navy-900 focus:border-royal-700 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError(null);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-navy-900"
                >
                  Change number
                </button>
                <button
                  type="submit"
                  disabled={loading || otp.length < 4}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gold-500 text-sm font-bold text-navy-950 transition hover:bg-gold-400 disabled:opacity-50"
                >
                  <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
