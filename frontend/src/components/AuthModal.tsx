"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { User } from "@/lib/types";

type AuthMode = "login" | "signup";
type AuthStep = "form" | "verify_email" | "forgot_request" | "forgot_reset" | "success";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local[0]}${"*".repeat(Math.min(local.length - 2, 5))}${local[local.length - 1]}@${domain}`;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-blue-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, completeAuth } = useFixSure();
  const [mode, setMode] = useState<AuthMode>("login");
  const [step, setStep] = useState<AuthStep>("form");

  // Shared / Login / Signup fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Email verification / Forgot password OTP
  const [pendingEmail, setPendingEmail] = useState("");
  const [editingPendingEmail, setEditingPendingEmail] = useState(false);
  const [correctedEmail, setCorrectedEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [resendSeconds, setResendSeconds] = useState(0);

  // Reset password fields
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  useEffect(() => {
    if (step === "verify_email" || step === "forgot_reset") {
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    }
  }, [step]);

  if (!isAuthModalOpen) return null;

  const otpValue = otpDigits.join("");
  const strength = getPasswordStrength(step === "forgot_reset" ? newPassword : password);

  const resetOtpBoxes = () => setOtpDigits(["", "", "", "", "", ""]);

  const handleClose = () => {
    setStep("form");
    setError(null);
    setNotice(null);
    setEditingPendingEmail(false);
    resetOtpBoxes();
    setAuthModalOpen(false);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setStep("form");
    setError(null);
    setNotice(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: User; access_token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
          remember_me: rememberMe,
        }),
      });
      setStep("success");
      setTimeout(() => {
        setStep("form");
        setPassword("");
        completeAuth(res.user, res.access_token);
      }, 650);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not sign in.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!fullName.trim() || fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!acceptTerms) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; email: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim(),
          phone,
          password,
          confirm_password: confirmPassword,
          accept_terms: acceptTerms,
        }),
      });
      setPendingEmail(res.email);
      setCorrectedEmail(res.email);
      resetOtpBoxes();
      setResendSeconds(30);
      setStep("verify_email");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySignupEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/auth/email/verify", {
        method: "POST",
        body: JSON.stringify({ email: pendingEmail, otp: otpValue }),
      });
      setEmail(pendingEmail);
      setPassword("");
      setConfirmPassword("");
      resetOtpBoxes();
      setMode("login");
      setStep("form");
      setNotice("Email verified successfully! Please sign in with your password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid verification code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async (purpose: "signup_verify" | "password_reset") => {
    if (resendSeconds > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/auth/email/resend", {
        method: "POST",
        body: JSON.stringify({ email: pendingEmail, purpose }),
      });
      resetOtpBoxes();
      setResendSeconds(30);
      setNotice("A new 6-digit verification code has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend code.");
    } finally {
      setLoading(false);
    }
  };

  const handleCorrectPendingEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ email: string }>("/auth/email/change-pending", {
        method: "POST",
        body: JSON.stringify({
          current_email: pendingEmail,
          new_email: correctedEmail.trim(),
        }),
      });
      setPendingEmail(res.email);
      setEmail(res.email);
      setEditingPendingEmail(false);
      resetOtpBoxes();
      setResendSeconds(30);
      setNotice(`Verification code sent to ${res.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update email.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const targetEmail = email.trim().toLowerCase();
      await apiFetch("/auth/password/forgot", {
        method: "POST",
        body: JSON.stringify({ email: targetEmail }),
      });
      setPendingEmail(targetEmail);
      resetOtpBoxes();
      setNewPassword("");
      setConfirmNewPassword("");
      setResendSeconds(30);
      setStep("forgot_reset");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmNewPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({
          email: pendingEmail,
          otp: otpValue,
          new_password: newPassword,
          confirm_password: confirmNewPassword,
        }),
      });
      setEmail(pendingEmail);
      setPassword("");
      resetOtpBoxes();
      setMode("login");
      setStep("form");
      setNotice("Password reset successfully! Sign in with your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((c, i) => {
        next[i] = c;
      });
      setOtpDigits(next);
      otpRefs.current[Math.min(chars.length, 5)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (clean && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const renderOtpBoxes = () => (
    <div className="flex justify-between gap-1.5 pt-1 sm:gap-2">
      {otpDigits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            otpRefs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={digit}
          aria-label={`OTP digit ${i + 1}`}
          onChange={(e) => handleOtpDigitChange(i, e.target.value)}
          onKeyDown={(e) => handleOtpKeyDown(i, e)}
          className="h-12 w-10 rounded-xl border border-slate-300 text-center font-mono text-lg font-bold text-navy-900 transition focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 focus:outline-none sm:w-11"
        />
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-950/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative my-auto grid w-full max-w-2xl overflow-hidden rounded-3xl border border-gold-500/25 bg-white shadow-2xl md:grid-cols-5"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-navy-900 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Luxury Brand Panel */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-7 text-white md:col-span-2 md:flex">
          <div>
            <div className="text-2xl font-extrabold tracking-tight">
              Fix<span className="text-gold-400">Sure</span>
            </div>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-gold-400">
              Your Reliable Fix
            </p>
            <h3 className="mt-6 font-display text-2xl font-bold leading-tight">
              Your Personalized Care Account.
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Book doorstep repairs, save your devices and addresses, and access digital warranty certificates in one place.
            </p>
          </div>

          <div className="space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-200">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-gold-400" />
              <span>Pay after Service · Upfront INR</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold-400" />
              <span>Cart &amp; Checkout Preserved</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Panel */}
        <div className="p-6 sm:p-7 md:col-span-3">
          {step === "form" && (
            <>
              <div className="mb-5 flex rounded-xl bg-slate-100 p-1 pr-8">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "login"
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("signup")}
                  className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "signup"
                      ? "bg-navy-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {notice && (
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  {notice}
                </div>
              )}

              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {mode === "login" ? (
                <form onSubmit={handleLogin} className="space-y-3.5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-navy-900">Welcome Back</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Sign in with your verified email and password.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-navy-900">Email Address *</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full rounded-xl border border-slate-300 pl-9 pr-3.5 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-navy-900">Password *</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-11 w-full rounded-xl border border-slate-300 pl-9 pr-10 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-navy-900"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-2 text-slate-600">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-navy-900"
                      />
                      <span>Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        setStep("forgot_request");
                      }}
                      className="font-semibold text-royal-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 text-sm font-semibold text-white transition hover:bg-royal-700 disabled:opacity-50"
                  >
                    <span>{loading ? "Signing in..." : "Sign In"}</span>
                    <ArrowRight className="h-4 w-4 text-gold-400" />
                  </button>

                  <p className="text-center text-xs text-slate-500">
                    Don&apos;t have an account?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("signup")}
                      className="font-semibold text-royal-700 hover:underline"
                    >
                      Create Account
                    </button>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-navy-900">Join FixSure</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Create your FixSure account and verify your email via OTP.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-navy-900">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-navy-900">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-navy-900">
                        Mobile (+91) *
                      </label>
                      <div className="flex items-center rounded-xl border border-slate-300 bg-white px-2.5 focus-within:border-gold-500">
                        <span className="border-r border-slate-200 pr-2 text-xs font-semibold text-navy-900">
                          +91
                        </span>
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="10 digits"
                          className="h-10 w-full bg-transparent px-2 text-sm text-navy-900 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-navy-900">Password *</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 8 chars, upper, lower & number"
                        className="h-10 w-full rounded-xl border border-slate-300 px-3.5 pr-10 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-navy-900"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {password.length > 0 && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex flex-1 gap-1">
                          {[1, 2, 3, 4].map((bar) => (
                            <span
                              key={bar}
                              className={`h-1 flex-1 rounded-full ${
                                bar <= strength.score ? strength.color : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">{strength.label}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-navy-900">Confirm Password *</label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="h-10 w-full rounded-xl border border-slate-300 px-3.5 pr-10 text-sm text-navy-900 transition focus:border-gold-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-navy-900"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 pt-0.5 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-navy-900"
                    />
                    <span>
                      I accept FixSure&apos;s{" "}
                      <Link href="/terms-conditions" onClick={handleClose} className="font-semibold text-royal-700 underline">
                        Terms &amp; Conditions
                      </Link>{" "}
                      and{" "}
                      <Link href="/privacy-policy" onClick={handleClose} className="font-semibold text-royal-700 underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 text-sm font-semibold text-white transition hover:bg-royal-700 disabled:opacity-50"
                  >
                    <span>{loading ? "Creating Account..." : "Create Account"}</span>
                    <ArrowRight className="h-4 w-4 text-gold-400" />
                  </button>
                </form>
              )}
            </>
          )}

          {step === "verify_email" && (
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-600">
                Email Verification
              </p>
              <h2 className="font-display text-2xl font-bold text-navy-900">
                Verify Your Email
              </h2>
              <p className="text-xs text-slate-500">
                We sent a 6-digit code to <strong className="text-navy-900">{maskEmail(pendingEmail)}</strong>. Valid for 5 minutes.
              </p>

              {notice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                  {notice}
                </div>
              )}
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {!editingPendingEmail ? (
                <form onSubmit={handleVerifySignupEmail} className="space-y-4">
                  {renderOtpBoxes()}

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Didn't receive the email?"}
                    </span>
                    <button
                      type="button"
                      disabled={resendSeconds > 0 || loading}
                      onClick={() => handleResendOtp("signup_verify")}
                      className="font-semibold text-royal-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                    >
                      Resend OTP
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpValue.length < 6}
                    className="flex h-11 w-full items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-navy-950 transition hover:bg-gold-400 disabled:opacity-50"
                  >
                    {loading ? "Verifying..." : "Verify Email"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingPendingEmail(true);
                      setError(null);
                    }}
                    className="w-full text-center text-xs font-semibold text-slate-500 hover:text-navy-900"
                  >
                    Correct email address
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCorrectPendingEmail} className="space-y-3">
                  <label className="block text-xs font-semibold text-navy-900">New Email Address</label>
                  <input
                    type="email"
                    required
                    value={correctedEmail}
                    onChange={(e) => setCorrectedEmail(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="h-10 flex-1 rounded-xl bg-navy-900 text-xs font-semibold text-white"
                    >
                      {loading ? "Sending..." : "Update & Send OTP"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPendingEmail(false)}
                      className="h-10 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {step === "forgot_request" && (
            <form onSubmit={handleForgotRequest} className="space-y-4">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </button>
              <h2 className="font-display text-2xl font-bold text-navy-900">Reset Password</h2>
              <p className="text-xs text-slate-500">
                Enter your registered email address and we&apos;ll send a 6-digit password reset code.
              </p>
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white hover:bg-royal-700 disabled:opacity-50"
              >
                {loading ? "Sending Code..." : "Send Reset OTP"}
              </button>
            </form>
          )}

          {step === "forgot_reset" && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <h2 className="font-display text-2xl font-bold text-navy-900">Set New Password</h2>
              <p className="text-xs text-slate-500">
                Enter the 6-digit code sent to <strong>{maskEmail(pendingEmail)}</strong> and choose a new password.
              </p>
              {notice && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                  {notice}
                </div>
              )}
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
              {renderOtpBoxes()}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Need another code?"}
                </span>
                <button
                  type="button"
                  disabled={resendSeconds > 0 || loading}
                  onClick={() => handleResendOtp("password_reset")}
                  className="font-semibold text-royal-700 hover:underline disabled:text-slate-400"
                >
                  Resend OTP
                </button>
              </div>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (8+ chars, upper, lower, number)"
                className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <input
                type="password"
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm new password"
                className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
              <button
                type="submit"
                disabled={loading || otpValue.length < 6}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-navy-950 hover:bg-gold-400 disabled:opacity-50"
              >
                {loading ? "Updating Password..." : "Reset Password"}
              </button>
            </form>
          )}

          <AnimatePresence>
            {step === "success" && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-10 text-center"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-navy-900">
                  You&apos;re Signed In
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Loading your personalized FixSure experience...
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
