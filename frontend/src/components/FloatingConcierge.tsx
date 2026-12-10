"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  CalendarCheck,
  Headphones,
  HelpCircle,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";
import { COOKIE_CONSENT_KEY } from "@/components/CookieConsentBanner";

const QUICK_ACTIONS = [
  { label: "Book a Repair", href: "/repair/mobile-repair", icon: CalendarCheck },
  { label: "Track My Repair", href: "/track", icon: MapPin },
  { label: "Raise a Support Ticket", href: "/dashboard?tab=support", icon: LifeBuoy },
  { label: "Contact Support", href: "/contact", icon: Mail },
  { label: "Frequently Asked Questions", href: "/faq", icon: HelpCircle },
  { label: "Corporate / B2B Enquiry", href: "/#contact", icon: Briefcase },
];

export function FloatingConcierge() {
  const pathname = usePathname();
  const { user, siteConfig } = useFixSure();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [avoidBottomBar, setAvoidBottomBar] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    const checkBottomObstacle = () => {
      const hasConsentDecision = Boolean(localStorage.getItem(COOKIE_CONSENT_KEY));
      setAvoidBottomBar(!hasConsentDecision);
    };
    checkBottomObstacle();
    window.addEventListener("fixsure:consent-updated", checkBottomObstacle);
    return () => window.removeEventListener("fixsure:consent-updated", checkBottomObstacle);
  }, []);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!mounted) return null;
  if (pathname?.startsWith("/management") || pathname?.startsWith("/admin")) return null;
  if (siteConfig?.interactive_repair?.support_widget_enabled === false) return null;

  const isCheckout = pathname?.startsWith("/checkout");
  const bottomOffsetClass =
    avoidBottomBar || isCheckout
      ? "bottom-[calc(env(safe-area-inset-bottom)+88px)] sm:bottom-6"
      : "bottom-[calc(env(safe-area-inset-bottom)+16px)] sm:bottom-6";

  const content = (
    <div
      className={`fixed right-4 z-40 flex flex-col items-end gap-2 sm:right-6 ${bottomOffsetClass}`}
    >
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="FixSure Support Panel"
          className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+80px)] z-50 max-h-[75dvh] overflow-y-auto rounded-2xl border border-[#C59B43]/40 bg-[#0B1F3A] p-4 text-white shadow-2xl sm:static sm:w-80"
        >
          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C59B43]">
                FixSure Support
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-200">
                {user?.name ? `Hi ${user.name.split(" ")[0]}, welcome` : "Welcome"} to FixSure. How can we assist you today?
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close FixSure Support"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-1.5">
            {QUICK_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#080F1C]/60 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:border-[#C59B43]/60 hover:text-[#C59B43]"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#C59B43]" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            <a
              href="tel:+919152613559"
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#C59B43] px-3 text-xs font-bold text-[#080F1C] transition hover:bg-[#d7ae56]"
            >
              <Phone className="h-3.5 w-3.5" />
              <span className="tabular-inr">Call Support</span>
            </a>
            <a
              href="https://wa.me/919152613559?text=Hi%20FixSure%2C%20I%20need%20assistance%20with%20a%20device%20repair."
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-600/90 px-3 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close FixSure Support" : "Open FixSure Support"}
        className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C59B43]/60 bg-[#0B1F3A] text-[#C59B43] shadow-[0_12px_32px_rgba(8,15,28,0.45)] transition hover:bg-[#163E7A] focus:outline-none focus:ring-2 focus:ring-[#C59B43]"
      >
        {open ? <X className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
      </button>
    </div>
  );

  return createPortal(content, document.body);
}
