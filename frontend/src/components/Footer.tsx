"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";
import { useAnimationMode } from "@/lib/motion";

export function Footer() {
  const { cities, siteConfig } = useFixSure();
  const { userDisabled, toggleUserMotion } = useAnimationMode(siteConfig);
  const company = siteConfig?.company || {};

  return (
    <footer className="bg-navy-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand */}
          <div>
            <img
              src="/brand/fixsure-logo-inverse.png"
              alt="FixSure — Your Reliable Fix"
              className="h-14 w-auto"
            />
            <p className="mt-4 text-sm leading-relaxed text-slate-300/90">
              Premium doorstep electronics repair for smartphones, tablets, MacBooks, and smartwatches with transparent upfront INR pricing.
            </p>
          </div>

          {/* Column 2: Services */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-400">
              Our Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/repair/mobile-repair" className="hover:text-white">Mobile Phone Repair</Link></li>
              <li><Link href="/repair/tablet-repair" className="hover:text-white">Tablet Repair</Link></li>
              <li><Link href="/repair/macbook-repair" className="hover:text-white">MacBook Repair</Link></li>
              <li><Link href="/repair/smartwatch-repair" className="hover:text-white">Smartwatch Repair</Link></li>
              <li><Link href="/screen-replacement" className="hover:text-white">Screen Replacement</Link></li>
              <li><Link href="/iphone-repair" className="hover:text-white">Apple Doorstep Care</Link></li>
            </ul>
          </div>

          {/* Column 3: Cities */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-400">
              Serviceable Cities
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {cities.slice(0, 10).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/mobile-phone-repair-in-${c.slug}`}
                    className="hover:text-white"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Company & Contact */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-400">
              Company & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/about-us" className="hover:text-white">About FixSure</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Repair Pricing</Link></li>
              <li><Link href="/track" className="hover:text-white">Track Your Booking</Link></li>
              <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link href="/blogs" className="hover:text-white">Care Guides & Blogs</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
            <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-xs text-slate-300">
              {(() => {
                const officeAddress =
                  company.office_address ||
                  "Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083";
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(officeAddress)}`;
                return (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open FixSure location in Google Maps"
                    className="group flex items-start gap-2 transition hover:text-white"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-400" />
                    <span className="underline-offset-4 group-hover:underline">
                      {officeAddress}{" "}
                      <span className="ml-1 inline-block text-[10px] font-semibold text-gold-400">
                        (View on Maps ↗)
                      </span>
                    </span>
                  </a>
                );
              })()}
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <a
                  href={`tel:+${(company.whatsapp_number || "919152613559").replace(/\D/g, "")}`}
                  className="tabular-inr font-bold text-gold-400 underline-offset-4 hover:text-white hover:underline"
                >
                  {company.support_phone || "+91 9152613559"}
                </a>
                <span className="text-slate-500">·</span>
                <a
                  href={`https://wa.me/${(company.whatsapp_number || "919152613559").replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-400 hover:text-emerald-300 hover:underline"
                >
                  WhatsApp
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <a
                  href={`mailto:${company.support_email || "support@fixsure.in"}`}
                  className="hover:text-white hover:underline"
                >
                  {company.support_email || "support@fixsure.in"}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Legal & Accessibility */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/warranty-policy" className="hover:text-white">Warranty Policy</Link>
            <Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms-conditions" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link href="/refund-policy" className="hover:text-white">Refund &amp; Cancellation</Link>
            <button
              type="button"
              onClick={toggleUserMotion}
              aria-pressed={userDisabled}
              className="text-left text-slate-400 underline-offset-4 hover:text-white hover:underline"
            >
              {userDisabled ? "Animations: Reduced" : "Reduce Motion"}
            </button>
          </div>
          <p>
            © {new Date().getFullYear()} FixSure. Independent third-party repair service. Device trademarks belong to their respective owners.
          </p>
        </div>
      </div>
    </footer>
  );
}
