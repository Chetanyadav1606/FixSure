"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronDown, Mail, Send, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";

const DEFAULT_FAQS = [
  {
    q: "Which devices does FixSure repair?",
    a: "FixSure services smartphones, tablets, MacBooks, and smartwatches across major brands listed in our catalog.",
  },
  {
    q: "How does FixSure doorstep repair work?",
    a: "Select your device and repair issue, check pincode serviceability, pick a convenient time slot, and a FixSure technician performs the service at your doorstep.",
  },
  {
    q: "How is repair pricing determined?",
    a: "All repair prices are shown upfront in INR before you confirm your booking, with itemized service quotes and optional coupon discounts.",
  },
  {
    q: "How long does a typical repair take?",
    a: "Estimated turnaround times are displayed next to each repair issue on your selected device page before booking.",
  },
  {
    q: "Do repairs include warranty coverage?",
    a: "Yes. Applicable warranty durations are shown clearly per repair item before checkout and remain visible in your customer dashboard after completion.",
  },
  {
    q: "How is my device data and privacy protected?",
    a: "Doorstep repairs are performed in your presence so your device stays in your sight. FixSure handles customer records strictly according to our Privacy Policy.",
  },
  {
    q: "Where is FixSure currently available?",
    a: "You can check exact pincode availability for doorstep or pick-up service directly on the checkout page or city selector across our supported cities.",
  },
  {
    q: "Can I cancel or reschedule a booking?",
    a: "Bookings that have not yet entered active repair can be cancelled from your customer dashboard, or you can contact FixSure support for scheduling assistance.",
  },
  {
    q: "Does FixSure support corporate and bulk device repairs?",
    a: "Yes. Use the Get in Touch form on this page and select 'Corporate and bulk repairs' with your company details and approximate device count.",
  },
  {
    q: "How do I track my repair booking?",
    a: "Track live repair milestones anytime from your FixSure Dashboard or the Track Booking page using your booking code.",
  },
];

const ENQUIRY_TYPES = [
  "General enquiry",
  "Repair assistance",
  "Warranty support",
  "Corporate and bulk repairs",
  "Business partnership",
  "Feedback or complaint",
  "Other",
];

export function FaqContactSection() {
  const { user, siteConfig } = useFixSure();
  const faqItems =
    siteConfig?.faqs?.items && siteConfig.faqs.items.length > 0
      ? siteConfig.faqs.items
      : DEFAULT_FAQS;

  const [openIdx, setOpenIdx] = useState<number | null>(0);

  // Contact form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [enquiryType, setEnquiryType] = useState(ENQUIRY_TYPES[0]);
  const [companyName, setCompanyName] = useState("");
  const [deviceCount, setDeviceCount] = useState("");
  const [deviceTypes, setDeviceTypes] = useState("");
  const [serviceLocation, setServiceLocation] = useState("");
  const [message, setMessage] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name && !name) setName(user.name);
    if (user?.email && !email) setEmail(user.email);
    if (user?.phone && !phone) setPhone(user.phone.replace(/^\+91/, ""));
  }, [user, name, email, phone]);

  const showCorporateFields =
    enquiryType === "Corporate and bulk repairs" || enquiryType === "Business partnership";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRefCode(null);
    if (!privacyConsent) {
      setError("Please accept the Privacy Policy consent before sending.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ reference_code: string; message: string }>("/enquiries", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          enquiry_type: enquiryType,
          company_name: showCorporateFields && companyName.trim() ? companyName.trim() : null,
          device_count: showCorporateFields && deviceCount ? parseInt(deviceCount, 10) : null,
          device_types: showCorporateFields && deviceTypes.trim() ? deviceTypes.trim() : null,
          service_location: showCorporateFields && serviceLocation.trim() ? serviceLocation.trim() : null,
          message: message.trim(),
          privacy_consent: privacyConsent,
          website_url: honeypot,
        }),
      });
      setRefCode(res.reference_code);
      setMessage("");
      setCompanyName("");
      setDeviceCount("");
      setDeviceTypes("");
      setServiceLocation("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="faq-contact" className="border-t border-slate-200/80 bg-ivory py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Column: FAQ Accordion */}
          <div className="lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-600">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              Expert care. Clear answers.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Everything you need to know about FixSure doorstep repairs, transparent INR pricing, warranties, and corporate care.
            </p>

            <div className="mt-8 space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:border-gold-500/60"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="font-display text-sm font-bold text-navy-900 sm:text-base">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-gold-600 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-slate-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-600">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Get in Touch Form */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-gold-500/30 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-6 text-white shadow-luxury sm:p-8">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
                <Mail className="h-3.5 w-3.5" />
                <span>Direct Concierge Desk</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                Let&apos;s get in touch.
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Have a repair question, warranty inquiry, or corporate device requirement? Send us a message and receive a tracked reference number.
              </p>

              {refCode ? (
                <div className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-950/50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                  <h4 className="mt-3 font-display text-lg font-bold text-white">
                    Enquiry Received
                  </h4>
                  <p className="mt-1 text-xs text-slate-200">
                    Your reference number is{" "}
                    <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-gold-300">
                      {refCode}
                    </span>
                    . We&apos;ve sent a confirmation to your email.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRefCode(null)}
                    className="mt-5 h-10 rounded-xl bg-gold-500 px-5 text-xs font-bold text-navy-950 hover:bg-gold-400"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
                  {/* Honeypot */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-200">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white placeholder:text-slate-400 focus:border-gold-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-200">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white placeholder:text-slate-400 focus:border-gold-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-200">
                        Mobile Number <span className="font-normal text-slate-400">(Optional)</span>
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 9XXXXXXXXX"
                        className="h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white placeholder:text-slate-400 focus:border-gold-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-200">
                        Enquiry Type *
                      </label>
                      <select
                        value={enquiryType}
                        onChange={(e) => setEnquiryType(e.target.value)}
                        className="h-10 w-full rounded-xl border border-white/15 bg-navy-900 px-3 text-sm text-white focus:border-gold-400 focus:outline-none"
                      >
                        {ENQUIRY_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {showCorporateFields && (
                    <div className="grid gap-3 rounded-2xl border border-gold-500/30 bg-white/5 p-3.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Company Name *"
                        className="h-9 rounded-xl border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-slate-300"
                      />
                      <input
                        type="number"
                        min={1}
                        value={deviceCount}
                        onChange={(e) => setDeviceCount(e.target.value)}
                        placeholder="Approx. Device Count"
                        className="h-9 rounded-xl border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-slate-300"
                      />
                      <input
                        type="text"
                        value={deviceTypes}
                        onChange={(e) => setDeviceTypes(e.target.value)}
                        placeholder="Device Types (e.g., iPhones, MacBooks)"
                        className="h-9 rounded-xl border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-slate-300"
                      />
                      <input
                        type="text"
                        value={serviceLocation}
                        onChange={(e) => setServiceLocation(e.target.value)}
                        placeholder="Service City / Location"
                        className="h-9 rounded-xl border border-white/15 bg-white/10 px-3 text-xs text-white placeholder:text-slate-300"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-200">
                      Message *
                    </label>
                    <textarea
                      rows={4}
                      required
                      minLength={10}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your device, repair requirement, or business enquiry..."
                      className="w-full rounded-xl border border-white/15 bg-white/10 p-3 text-sm text-white placeholder:text-slate-400 focus:border-gold-400 focus:outline-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={privacyConsent}
                      onChange={(e) => setPrivacyConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-white/20 accent-gold-500"
                    />
                    <span>
                      I agree to FixSure processing this enquiry in accordance with the{" "}
                      <Link href="/privacy-policy" className="font-semibold text-gold-400 underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>

                  {error && (
                    <div className="rounded-xl border border-red-400/30 bg-red-950/60 px-3.5 py-2 text-xs text-red-200">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold-500 text-sm font-bold text-navy-950 transition hover:bg-gold-400 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>{submitting ? "Sending Enquiry..." : "Send Enquiry"}</span>
                  </button>

                  <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5 text-gold-400" />
                    <span>Tracked response via FixSure Control Center</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
