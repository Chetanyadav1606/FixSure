import React from "react";
import Link from "next/link";

const TABS = [
  { label: "Warranty Policy", href: "/warranty-policy", key: "warranty" },
  { label: "Privacy Policy", href: "/privacy-policy", key: "privacy" },
  { label: "Terms & Conditions", href: "/terms-conditions", key: "terms" },
  { label: "Refund & Cancellation", href: "/refund-policy", key: "refund" },
] as const;

export function LegalPageLayout({
  active,
  title,
  children,
}: {
  active: "warranty" | "privacy" | "terms" | "refund";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
        Legal & Policies
      </p>
      <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">{title}</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              active === t.key
                ? "bg-navy-900 text-white"
                : "border border-slate-200 bg-white text-navy-900 hover:border-gold-500"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-5 rounded-2xl bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-card sm:p-8">
        {children}
      </div>
    </div>
  );
}
