import React from "react";
import Link from "next/link";
import { ArrowRight, Laptop, Smartphone, Tablet, Watch } from "lucide-react";

const APPLE_CATEGORIES = [
  {
    title: "iPhone Repair",
    desc: "Screen, battery, back glass, charging port & Face ID care.",
    href: "/repair-brand/apple?category=mobile-repair",
    icon: Smartphone,
  },
  {
    title: "iPad Repair",
    desc: "Display, digitizer, battery, and USB-C port service.",
    href: "/repair-brand/apple?category=tablet-repair",
    icon: Tablet,
  },
  {
    title: "MacBook Repair",
    desc: "Retina display, battery, keyboard, and logic board diagnostics.",
    href: "/repair-brand/apple?category=macbook-repair",
    icon: Laptop,
  },
  {
    title: "Apple Watch Repair",
    desc: "OLED glass, battery, and digital crown restoration.",
    href: "/repair-brand/apple?category=smartwatch-repair",
    icon: Watch,
  },
];

export default function AppleRepairPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
          Apple Doorstep Solution
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
          Dedicated Care for Your Apple Devices
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          From iPhone 16 Pro Max to MacBook Air M3, view transparent INR pricing and schedule a doorstep or Pick & Drop repair visit.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {APPLE_CATEGORIES.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.title}
              href={item.href}
              className="group flex flex-col justify-between rounded-2xl bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-navy-900">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
              </div>
              <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-royal-700">
                <span>Select Model</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
