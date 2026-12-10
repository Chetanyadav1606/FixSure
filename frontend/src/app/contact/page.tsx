"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";

export default function ContactPage() {
  const { siteConfig } = useFixSure();
  const company = siteConfig?.company || {};

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/content/contact", {
        method: "POST",
        body: JSON.stringify({
          name,
          email: email || null,
          phone,
          subject: "Website Contact Form",
          message,
        }),
      });
      setSubmitted(true);
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
          Get In Touch
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">
          Contact FixSure Support
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Questions about a repair quote, doorstep coverage, or an existing booking? Send us a message below.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-start gap-3.5">
              <MapPin className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <h2 className="font-display text-sm font-bold text-navy-900">Service Hub</h2>
                {(() => {
                  const addr =
                    company.office_address ||
                    "Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East), Mumbai - 400083";
                  return (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 block text-sm text-slate-600 underline-offset-4 hover:text-royal-700 hover:underline"
                    >
                      {addr} <span className="ml-1 text-xs font-semibold text-gold-600">(Open in Google Maps ↗)</span>
                    </a>
                  );
                })()}
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-start gap-3.5">
              <Phone className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <h2 className="font-display text-sm font-bold text-navy-900">Call / WhatsApp</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <a
                    href="tel:+919152613559"
                    className="tabular-inr inline-flex items-center gap-1.5 rounded-lg bg-gold-100 px-3 py-1.5 text-sm font-bold text-navy-900 transition hover:bg-gold-500 hover:text-navy-950"
                  >
                    {company.support_phone || "+91 9152613559"}
                  </a>
                  <a
                    href="https://wa.me/919152613559"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Chat on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <div className="flex items-start gap-3.5">
              <Mail className="mt-0.5 h-5 w-5 text-gold-600" />
              <div>
                <h2 className="font-display text-sm font-bold text-navy-900">Email</h2>
                <a
                  href={`mailto:${company.support_email || "support@fixsure.in"}`}
                  className="mt-1 inline-block text-sm text-royal-700 hover:underline"
                >
                  {company.support_email || "support@fixsure.in"}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-card sm:p-8 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-navy-900">Send Us a Message</h2>
          {submitted ? (
            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" />
                <span>Message Received</span>
              </div>
              <p className="mt-1">Thank you for contacting FixSure. Our team will respond shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy-900">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy-900">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-300 px-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Your Message *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3.5 text-sm focus:border-royal-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="h-11 rounded-xl bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-royal-700 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Submit Inquiry"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
