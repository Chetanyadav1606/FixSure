"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { COOKIE_CONSENT_KEY } from "@/components/CookieConsentBanner";

const SESSION_KEY = "fixsure_analytics_sid_v1";

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `fs_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

function sendPageView(pathname: string) {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(COOKIE_CONSENT_KEY) !== "accepted") return;
  if (!pathname || pathname.startsWith("/management") || pathname.startsWith("/admin")) {
    return;
  }
  const sid = getOrCreateSessionId();
  const params = new URLSearchParams(window.location.search);
  apiFetch("/analytics/track", {
    method: "POST",
    body: JSON.stringify({
      session_id: sid,
      event_name: "page_viewed",
      page_path: pathname,
      referrer: document.referrer || null,
      utm_source: params.get("utm_source"),
      utm_medium: params.get("utm_medium"),
      utm_campaign: params.get("utm_campaign"),
    }),
  }).catch(() => {});
}

export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    sendPageView(pathname);

    const onConsent = () => sendPageView(pathname);
    window.addEventListener("fixsure:consent-updated", onConsent);
    return () => window.removeEventListener("fixsure:consent-updated", onConsent);
  }, [pathname]);

  return null;
}
