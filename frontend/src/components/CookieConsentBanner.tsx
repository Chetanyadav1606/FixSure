"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const COOKIE_CONSENT_KEY = "fixsure_cookie_consent_v1";

export function CookieConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/management") || pathname?.startsWith("/admin")) {
      setVisible(false);
      return;
    }
    const existing = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!existing) {
      setVisible(true);
    }
  }, [pathname]);

  const decide = (choice: "accepted" | "rejected") => {
    localStorage.setItem(COOKIE_CONSENT_KEY, choice);
    setVisible(false);
    window.dispatchEvent(new CustomEvent("fixsure:consent-updated", { detail: choice }));
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and Privacy Consent"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-4xl rounded-2xl border border-[#C59B43]/40 bg-[#0B1F3A] p-4 text-white shadow-2xl sm:p-5"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="text-xs leading-relaxed text-slate-200">
          <p className="font-bold text-[#C59B43]">Cookie &amp; Privacy Preferences</p>
          <p className="mt-1">
            FixSure uses essential cookies for login sessions and security, plus optional first-party analytics to improve repair booking reliability. You can accept or reject non-essential analytics at any time. See our{" "}
            <Link href="/privacy-policy" className="font-semibold text-[#C59B43] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => decide("rejected")}
            className="h-9 rounded-full border border-white/25 px-4 text-xs font-semibold text-white transition hover:border-white"
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={() => decide("accepted")}
            className="h-9 rounded-full bg-[#C59B43] px-4 text-xs font-bold text-[#080F1C] transition hover:bg-[#d7ae56]"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
