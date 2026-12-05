"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarCheck,
  ChevronDown,
  HelpCircle,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User as UserIcon,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useFixSure } from "@/context/FixSureContext";
import type { DeviceModel } from "@/lib/types";

const NAV_LINKS = [
  { label: "Mobile", href: "/repair/mobile-repair" },
  { label: "Tablet", href: "/repair/tablet-repair" },
  { label: "MacBook", href: "/repair/macbook-repair" },
  { label: "Watch", href: "/repair/smartwatch-repair" },
];

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return "FS";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getFirstName(name?: string | null): string {
  if (!name || !name.trim()) return "Account";
  return name.trim().split(/\s+/)[0];
}

function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  return `${phone.slice(0, 3)} ******${phone.slice(-4)}`;
}

export function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    selectedCity,
    setCityModalOpen,
    cart,
    user,
    setAuthModalOpen,
    logout,
  } = useFixSure();

  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<DeviceModel[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(() => {
      apiFetch<DeviceModel[]>(`/catalog/search?q=${encodeURIComponent(trimmed)}`)
        .then((list) => {
          setResults(list);
          setSearchOpen(true);
        })
        .catch(() => setResults([]));
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const firstName = getFirstName(user?.name);
  const initials = getInitials(user?.name);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-slate-200/80 bg-white/95 shadow-nav backdrop-blur-xl"
          : "border-b border-slate-200/60 bg-white/98 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[64px] max-w-7xl items-center justify-between gap-1.5 px-3 sm:h-[68px] sm:gap-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center py-1" aria-label="FixSure Home">
          <img
            src="/brand/fixsure-logo-header.png"
            alt="FixSure"
            className="h-6 w-auto sm:h-9"
          />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Device Categories">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active ? "text-navy-900" : "text-slate-600 hover:text-navy-900"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-gold-100"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div ref={searchBoxRef} className="relative hidden max-w-sm flex-1 md:block lg:max-w-md">
          <div className="flex h-10 items-center rounded-full border border-slate-200/90 bg-[#F4F6F9] px-2 transition-all focus-within:border-gold-500 focus-within:bg-white focus-within:shadow-sm">
            <button
              type="button"
              onClick={() => setCityModalOpen(true)}
              className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-navy-900 transition hover:bg-white"
              aria-label="Select City"
            >
              <MapPin className="h-3.5 w-3.5 text-gold-600" />
              <span>{selectedCity?.name || "City"}</span>
              <ChevronDown className="h-3 w-3 text-slate-500" />
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <Search className="ml-1.5 h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => results.length > 0 && setSearchOpen(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search iPhone 15, MacBook..."
              className="w-full bg-transparent px-2 text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  setSearchOpen(false);
                }}
                className="p-1 text-slate-400 hover:text-navy-900"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {searchOpen && results.length > 0 && (
            <div className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
              {results.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setQuery("");
                    router.push(`/brand-issues/${m.slug}`);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition hover:bg-ivory"
                >
                  <div>
                    <div className="text-sm font-semibold text-navy-900">{m.name}</div>
                    <div className="text-xs text-slate-500">
                      {m.brand_name} {m.series ? `• ${m.series}` : ""}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-royal-700">Configure →</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          <a
            href="tel:+919152613559"
            className="hidden items-center gap-1.5 rounded-full border border-gold-500/50 bg-gold-100/70 px-3 py-1.5 text-xs font-bold text-navy-900 transition hover:bg-gold-500 hover:text-navy-950 xl:flex"
            aria-label="Call FixSure at 9152613559"
          >
            <Phone className="h-3.5 w-3.5 text-gold-600" />
            <span className="tabular-inr">9152613559</span>
          </a>

          <button
            type="button"
            onClick={() => setCityModalOpen(true)}
            className="flex h-8 items-center gap-1 rounded-full border border-slate-200 px-2 text-[11px] font-semibold text-navy-900 sm:h-9 sm:px-2.5 sm:text-xs md:hidden"
            aria-label="Select City"
          >
            <MapPin className="h-3 w-3 shrink-0 text-gold-600 sm:h-3.5 sm:w-3.5" />
            <span className="max-w-[48px] truncate sm:max-w-[70px]">{selectedCity?.name || "City"}</span>
          </button>

          <Link
            href={cart.items.length > 0 ? "/checkout" : "/repair/mobile-repair"}
            className="relative flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 text-sm font-medium text-navy-900 transition hover:border-gold-500 sm:h-10 sm:px-3"
            aria-label="Repair Cart"
          >
            <ShoppingBag className="h-4 w-4 text-navy-900" />
            <span className="hidden sm:inline">Cart</span>
            {cart.items.length > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-navy-950 sm:h-5 sm:min-w-[20px] sm:px-1.5 sm:text-xs">
                {cart.items.length}
              </span>
            )}
          </Link>

          {user ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-label="Account Menu"
                className="flex h-8 items-center gap-2 rounded-full border border-gold-500/40 bg-navy-900 pl-1 pr-2.5 text-xs font-semibold text-white transition hover:bg-royal-700 sm:h-10 sm:pr-3.5 sm:text-sm"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-navy-950 sm:h-7 sm:w-7">
                  {initials}
                </span>
                <span className="hidden max-w-[96px] truncate min-[380px]:inline">
                  Hi, {firstName}
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-gold-400 sm:block" />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl"
                  >
                    <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-900 font-display text-xs font-bold text-gold-400">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">
                          {user.name || "FixSure Customer"}
                        </p>
                        {user.role === "super_admin" ? (
                          <p className="mt-0.5 inline-flex items-center rounded-md bg-[#0B1F3A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C59B43]">
                            Super Admin · Business Owner
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500">{maskPhone(user.phone)}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-1 space-y-0.5 text-sm">
                      <Link
                        href="/dashboard?tab=profile"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <UserIcon className="h-4 w-4 text-gold-600" />
                        <span>My Profile</span>
                      </Link>
                      <Link
                        href="/dashboard?tab=bookings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <CalendarCheck className="h-4 w-4 text-gold-600" />
                        <span>My Bookings</span>
                      </Link>
                      <Link
                        href="/dashboard?tab=addresses"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <MapPin className="h-4 w-4 text-gold-600" />
                        <span>Saved Addresses</span>
                      </Link>
                      <Link
                        href="/dashboard?tab=devices"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <Smartphone className="h-4 w-4 text-gold-600" />
                        <span>My Devices</span>
                      </Link>
                      <Link
                        href="/dashboard?tab=warranties"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <ShieldCheck className="h-4 w-4 text-gold-600" />
                        <span>My Warranties</span>
                      </Link>
                      <Link
                        href="/dashboard?tab=support"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-navy-900 hover:bg-ivory"
                      >
                        <HelpCircle className="h-4 w-4 text-gold-600" />
                        <span>Help &amp; Support</span>
                      </Link>
                      {user.role === "super_admin" && (
                        <Link
                          href="/management"
                          onClick={() => setAccountMenuOpen(false)}
                          className="mt-1 flex items-center justify-between rounded-xl bg-[#0B1F3A] px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[#C59B43] shadow-sm hover:bg-[#111D30]"
                        >
                          <span>Admin Control Center</span>
                          <span>→</span>
                        </Link>
                      )}
                      {user.role === "technician" && (
                        <Link
                          href="/technician"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block rounded-xl bg-navy-900/5 px-3 py-2 text-xs font-bold uppercase tracking-wider text-royal-700 hover:bg-ivory"
                        >
                          Technician Portal →
                        </Link>
                      )}
                    </div>

                    <div className="mt-1 border-t border-slate-100 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="Login"
              className="flex h-8 items-center gap-1.5 rounded-full bg-navy-900 px-2.5 text-xs font-semibold text-white transition hover:bg-royal-700 sm:h-10 sm:px-4 sm:text-sm"
            >
              <UserIcon className="h-3.5 w-3.5 text-gold-400 sm:h-4 sm:w-4" />
              <span className="hidden min-[380px]:inline">Login</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 text-navy-900 sm:h-9 sm:w-9 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
          >
            <div className="mb-3 flex items-center rounded-xl border border-slate-200 bg-[#F4F6F9] px-3 py-2">
              <Search className="mr-2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search device model..."
                className="w-full bg-transparent text-sm text-navy-900 focus:outline-none"
              />
            </div>
            {results.length > 0 && (
              <div className="mb-3 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1">
                {results.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setQuery("");
                      setResults([]);
                      router.push(`/brand-issues/${m.slug}`);
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-900 hover:bg-ivory"
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-navy-900"
                >
                  {item.label} Repair
                </Link>
              ))}
              <Link
                href="/screen-replacement"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-navy-900"
              >
                Screen Repair
              </Link>
              <Link
                href="/track"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-navy-900"
              >
                Track Booking
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              <a
                href="tel:+919152613559"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2.5 text-xs font-bold text-gold-400"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call 9152613559</span>
              </a>
              <a
                href="https://wa.me/919152613559"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
