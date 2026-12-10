"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Command,
  Database,
  DollarSign,
  Download,
  FileText,
  Globe,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Package,
  Radio,
  RefreshCw,
  Search,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { apiFetch, formatINR, setStoredToken } from "@/lib/api";

type SectionId =
  | "overview"
  | "analytics"
  | "visitors"
  | "live"
  | "activity"
  | "customers"
  | "bookings"
  | "tickets"
  | "enquiries"
  | "leads"
  | "technicians"
  | "catalog"
  | "services"
  | "inventory"
  | "warranties"
  | "finance"
  | "cms"
  | "features"
  | "health"
  | "errors"
  | "security"
  | "audit"
  | "deployment";

interface AdminUser {
  id: number;
  name?: string | null;
  email?: string | null;
  phone: string;
  role: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1"
    ? "/api/v1"
    : "http://127.0.0.1:8000/api/v1");

const NAV_GROUPS: Array<{
  group: string;
  items: Array<{ id: SectionId; label: string; icon: any }>;
}> = [
  {
    group: "COMMAND CENTER",
    items: [
      { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
      { id: "analytics", label: "Business Analytics", icon: BarChart3 },
      { id: "visitors", label: "Website Analytics", icon: Globe },
      { id: "live", label: "Live Visitors", icon: Radio },
      { id: "activity", label: "Activity Timeline", icon: Activity },
    ],
  },
  {
    group: "BUSINESS OPERATIONS",
    items: [
      { id: "customers", label: "Customers", icon: Users },
      { id: "bookings", label: "Repair Bookings", icon: Calendar },
      { id: "tickets", label: "Support Tickets", icon: LifeBuoy },
      { id: "enquiries", label: "Customer Enquiries", icon: Inbox },
      { id: "leads", label: "B2B Leads", icon: Briefcase },
      { id: "technicians", label: "Technicians", icon: Package },
      { id: "catalog", label: "Device Catalog", icon: Smartphone },
      { id: "services", label: "Services & Pricing", icon: Wrench },
      { id: "inventory", label: "Spare Parts & Inventory", icon: Package },
      { id: "warranties", label: "Warranties", icon: ShieldCheck },
      { id: "finance", label: "Finance & Revenue", icon: DollarSign },
    ],
  },
  {
    group: "WEBSITE MANAGEMENT",
    items: [
      { id: "cms", label: "CMS, FAQs & Banners", icon: FileText },
      { id: "features", label: "Feature Control", icon: Command },
    ],
  },
  {
    group: "SYSTEM MANAGEMENT",
    items: [
      { id: "health", label: "System, DB & SMTP", icon: Server },
      { id: "errors", label: "Error Logs", icon: AlertTriangle },
      { id: "security", label: "Security & 2FA", icon: ShieldAlert },
      { id: "audit", label: "Audit Logs", icon: Database },
      { id: "deployment", label: "Deployment Info", icon: Command },
    ],
  },
];

export default function ManagementCommandCenterPage() {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [csrfToken, setCsrfToken] = useState("");

  // Theme & layout (clean ivory/white main workspace default + deep navy sidebar, optional dark mode)
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [section, setSection] = useState<SectionId>("overview");
  const [dateDays, setDateDays] = useState(30);
  const [toast, setToast] = useState<string | null>(null);

  // Auth form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState<"none" | "forgot" | "reset">("none");
  const [resetOtp, setResetOtp] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [resetTotp, setResetTotp] = useState("");

  // Data state
  const [cmdOverview, setCmdOverview] = useState<any>(null);
  const [legacyOverview, setLegacyOverview] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [visitorAnalytics, setVisitorAnalytics] = useState<any>(null);
  const [liveVisitors, setLiveVisitors] = useState<any>(null);
  const [activityFeed, setActivityFeed] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [bookingSearch, setBookingSearch] = useState("");
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketReplyText, setTicketReplyText] = useState("");
  const [ticketInternal, setTicketInternal] = useState(false);
  const [ticketStats, setTicketStats] = useState<any>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [selectedEnquiry, setSelectedEnquiry] = useState<any>(null);
  const [replySubject, setReplySubject] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [finance, setFinance] = useState<any>(null);
  const [cmsData, setCmsData] = useState<Record<string, any>>({});
  const [faqJsonText, setFaqJsonText] = useState("[]");
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementEnabled, setAnnouncementEnabled] = useState(false);
  const [sysHealth, setSysHealth] = useState<any>(null);
  const [sysPerf, setSysPerf] = useState<any>(null);
  const [sysVercel, setSysVercel] = useState<any>(null);
  const [errorsList, setErrorsList] = useState<any[]>([]);
  const [securityEvents, setSecurityEvents] = useState<any>(null);
  const [secStatus, setSecStatus] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState("");
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[]>([]);

  // Operations forms
  const [newBrand, setNewBrand] = useState({ name: "", slug: "" });
  const [newModel, setNewModel] = useState({ category_id: 1, brand_id: 1, name: "", slug: "", image_url: "", is_popular: true });
  const [newIssue, setNewIssue] = useState({ name: "", slug: "", estimated_duration_mins: 45, warranty_days: 90, parts_quality: "OEM-Grade Tested" });
  const [priceForm, setPriceForm] = useState({ device_model_id: 1, repair_issue_id: 1, mrp_inr: "5999", sale_price_inr: "4999" });
  const [newTech, setNewTech] = useState({ name: "", phone: "", employee_code: "", city_id: 1, specialties: "Smartphones & Tablets" });
  const [inventoryData, setInventoryData] = useState<{ items: any[]; low_stock_count: number; total_skus: number }>({ items: [], low_stock_count: 0, total_skus: 0 });
  const [newPart, setNewPart] = useState({ name: "", sku: "", part_category: "Display", supplier_name: "", purchase_cost_inr: "0", selling_price_inr: "0", available_stock: "0", low_stock_threshold: "5" });
  const [expensesData, setExpensesData] = useState<{ total_expenses_inr: number; items: any[] }>({ total_expenses_inr: 0, items: [] });
  const [newExpense, setNewExpense] = useState({ category: "Parts Purchase", description: "", amount_inr: "", expense_date: new Date().toISOString().slice(0, 10) });
  const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({});
  const [featurePassword, setFeaturePassword] = useState("");
  const [bulkPrice, setBulkPrice] = useState({ percent_change: "0", flat_delta_inr: "0" });
  const [homepageMedia, setHomepageMedia] = useState({
    hero_poster_url: "/media/fixsure-hero-poster.webp",
    hero_video_desktop_url: "/media/fixsure-hero-cinematic-desktop.mp4",
    hero_video_mobile_url: "/media/fixsure-hero-cinematic-mobile.mp4",
    hero_video_webm_url: "/media/fixsure-hero-cinematic.webm",
    hero_autoplay: true,
    brand_film_enabled: true,
    brand_film_url: "/media/fixsure-brand-film-60s.mp4",
    brand_film_thumbnail_url: "/media/fixsure-brand-film-thumbnail.webp",
    brand_film_vtt_url: "/media/fixsure-brand-film-en.vtt",
    brand_film_heading: "From Broken to Better.",
    brand_film_description: "Discover how FixSure brings professional device repair directly to your doorstep.",
    brand_film_cta_text: "Book My Repair",
  });
  const [interactiveRepair, setInteractiveRepair] = useState({
    enabled: true,
    eyebrow: "BEFORE & AFTER RESTORATION",
    heading: "Shattered Glass to Factory-Grade Precision.",
    description:
      "Drag the divider or tap Restore Device to compare cracked glass against an OEM-grade replacement, calibrated and tested at your doorstep.",
    before_image_url: "/devices/phone-damaged.webp",
    after_image_url: "/devices/phone-restored.webp",
    default_slider_position: 50,
    restore_animation_enabled: true,
    cta_text: "Book My Repair",
    cta_href: "/book",
    support_widget_enabled: true,
  });
  const [websiteExperience, setWebsiteExperience] = useState({
    intro_enabled: true,
    intro_duration_ms: 2400,
    intro_frequency: "once_per_session",
    emergency_disable_all: false,
    hero_eyebrow: "PRECISION. CONVENIENCE. CARE.",
    hero_headline_primary: "Life doesn't stop when your phone breaks.",
    hero_headline_accent: "Neither do we.",
    hero_description: "Professional device repairs, delivered directly to your doorstep.",
    hero_cta_text: "Book My Repair",
    hero_poster_url: "/media/fixsure-hero-poster.webp",
    hero_video_desktop_url: "",
    hero_video_mobile_url: "",
    animations_enabled: true,
    animation_intensity: "balanced",
    hardware_explorer: {
      enabled: true,
      eyebrow: "EXPLORE YOUR DEVICE",
      heading: "Precision Hardware Explorer",
      description:
        "Inspect internal smartphone components, common failure symptoms, and applicable FixSure repair services.",
    },
    section_order: [
      "hero",
      "device_categories",
      "before_after",
      "hardware_explorer",
      "brands_showcase",
      "brand_film",
      "craftsmanship",
      "faq_contact",
    ],
    section_visibility: {
      hero: true,
      device_categories: true,
      before_after: true,
      hardware_explorer: true,
      brands_showcase: true,
      brand_film: true,
      craftsmanship: true,
      faq_contact: true,
    } as Record<string, boolean>,
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const mgmtFetch = useCallback(
    async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      let effectiveCsrf = csrfToken;
      if (!effectiveCsrf && typeof document !== "undefined") {
        const match = document.cookie.match(/(?:^|;\s*)fixsure_csrf=([^;]+)/);
        if (match) effectiveCsrf = decodeURIComponent(match[1]);
      }
      if (effectiveCsrf) headers.set("X-FixSure-CSRF", effectiveCsrf);
      return apiFetch<T>(path, { ...options, headers });
    },
    [csrfToken]
  );

  const loadAll = useCallback(async () => {
    const pick = <T,>(res: PromiseSettledResult<T>, fallback: T): T =>
      res.status === "fulfilled" ? res.value : fallback;
    try {
      const results = await Promise.allSettled([
        mgmtFetch<any>(`/management/command/overview?days=${dateDays}`),
        mgmtFetch<any>("/management/overview"),
        mgmtFetch<any>(`/management/analytics?days=${dateDays}`),
        mgmtFetch<any>(`/management/visitors/analytics?days=${dateDays}`),
        mgmtFetch<any>("/management/visitors/live"),
        mgmtFetch<any[]>("/management/activity?limit=100"),
        mgmtFetch<any[]>("/management/customers"),
        mgmtFetch<any[]>("/management/bookings"),
        mgmtFetch<any[]>("/management/tickets"),
        mgmtFetch<any>("/management/tickets/analytics/summary"),
        mgmtFetch<any[]>("/management/enquiries"),
        mgmtFetch<any[]>("/management/technicians"),
        mgmtFetch<any[]>("/management/categories"),
        mgmtFetch<any[]>("/management/brands"),
        mgmtFetch<any[]>("/management/models"),
        mgmtFetch<any[]>("/management/issues"),
        mgmtFetch<any[]>("/management/warranties"),
        mgmtFetch<any>("/management/finance"),
        mgmtFetch<Record<string, any>>("/management/cms"),
        mgmtFetch<any>("/management/system/health"),
        mgmtFetch<any>("/management/system/performance"),
        mgmtFetch<any>("/management/system/vercel"),
        mgmtFetch<any[]>("/management/errors"),
        mgmtFetch<any>("/management/security/events"),
        mgmtFetch<any>("/management/security/status"),
        mgmtFetch<any[]>("/management/notifications"),
        mgmtFetch<any[]>("/management/audit-logs"),
        mgmtFetch<any>("/management/inventory"),
        mgmtFetch<any>("/management/finance/expenses"),
        mgmtFetch<any>("/management/features"),
      ]);
      const [
        cOv, lOv, ana, vAna, liveV, act, custs, bks, tkts, tStats, enqs, techs, cats, brs, mds, iss, warrs, fin, cms, hlt, prf, vrc, errs, secEv, secSt, notifs, aud, inv, exp, ftr
      ] = results;
      if (cOv.status === "rejected") {
        const msg = cOv.reason instanceof Error ? cOv.reason.message : "";
        if (msg.toLowerCase().includes("two-factor") || msg.toLowerCase().includes("enrollment")) {
          if (secSt.status === "fulfilled" && !secSt.value?.totp_enabled) {
            setSection("security");
            showToast("Complete 2FA enrollment in Security & 2FA to unlock all modules.");
          } else {
            setAdminUser(null);
            setLoginError("Please sign in with your 2FA code to access the Admin Control Center.");
          }
        }
      }
      if (cOv.status === "fulfilled") setCmdOverview(cOv.value);
      if (lOv.status === "fulfilled") setLegacyOverview(lOv.value);
      if (ana.status === "fulfilled") setAnalytics(ana.value);
      if (vAna.status === "fulfilled") setVisitorAnalytics(vAna.value);
      if (liveV.status === "fulfilled") setLiveVisitors(liveV.value);
      setActivityFeed(pick(act, []));
      setCustomers(pick(custs, []));
      setBookings(pick(bks, []));
      setTickets(pick(tkts, []));
      if (tStats.status === "fulfilled") setTicketStats(tStats.value);
      setEnquiries(pick(enqs, []));
      setTechnicians(pick(techs, []));
      setCategories(pick(cats, []));
      setBrands(pick(brs, []));
      setModels(pick(mds, []));
      setIssues(pick(iss, []));
      setWarranties(pick(warrs, []));
      if (fin.status === "fulfilled") setFinance(fin.value);
      if (cms.status === "fulfilled") {
        setCmsData(cms.value);
        setFaqJsonText(JSON.stringify(cms.value?.faqs?.items || [], null, 2));
        setAnnouncementText(cms.value?.announcement?.text || "");
        setAnnouncementEnabled(Boolean(cms.value?.announcement?.enabled));
        if (cms.value?.homepage_media) {
          setHomepageMedia((prev) => ({ ...prev, ...cms.value.homepage_media }));
        }
        if (cms.value?.interactive_repair) {
          setInteractiveRepair((prev) => ({ ...prev, ...cms.value.interactive_repair }));
        }
        if (cms.value?.website_experience) {
          setWebsiteExperience((prev) => ({
            ...prev,
            ...cms.value.website_experience,
            hardware_explorer: {
              ...prev.hardware_explorer,
              ...(cms.value.website_experience.hardware_explorer || {}),
            },
            section_visibility: {
              ...prev.section_visibility,
              ...(cms.value.website_experience.section_visibility || {}),
            },
          }));
        }
      }
      if (hlt.status === "fulfilled") setSysHealth(hlt.value);
      if (prf.status === "fulfilled") setSysPerf(prf.value);
      if (vrc.status === "fulfilled") setSysVercel(vrc.value);
      setErrorsList(pick(errs, []));
      if (secEv.status === "fulfilled") setSecurityEvents(secEv.value);
      if (secSt.status === "fulfilled") setSecStatus(secSt.value);
      setNotifications(pick(notifs, []));
      setAudits(pick(aud, []));
      if (inv.status === "fulfilled") setInventoryData(inv.value);
      if (exp.status === "fulfilled") setExpensesData(exp.value);
      if (ftr.status === "fulfilled") setFeatureFlags(ftr.value?.flags || {});
    } catch {
      // handled gracefully
    }
  }, [dateDays, mgmtFetch]);

  useEffect(() => {
    apiFetch<AdminUser>("/auth/me")
      .then((u) => {
        if (u.role === "super_admin") setAdminUser(u);
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (adminUser?.role === "super_admin") loadAll();
  }, [adminUser, loadAll]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Poll live visitors every 15s while on Live tab
  useEffect(() => {
    if (!adminUser || section !== "live") return;
    const id = setInterval(() => {
      mgmtFetch<any>("/management/visitors/live").then(setLiveVisitors).catch(() => {});
    }, 15000);
    return () => clearInterval(id);
  }, [adminUser, section, mgmtFetch]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginNotice(null);
    setLoginBusy(true);
    try {
      const res = await apiFetch<any>("/management/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
          totp_code: totpCode.trim() || null,
          recovery_code: recoveryCode.trim() || null,
        }),
      });
      if (res.requires_totp) {
        setRequiresTotp(true);
        setLoginBusy(false);
        return;
      }
      setStoredToken(res.access_token);
      setCsrfToken(res.csrf_token || "");
      setAdminUser(res.user);
      setLoginPassword("");
      setTotpCode("");
      setRecoveryCode("");
      if (res.totp_setup_required) setSection("security");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    setStoredToken(null);
    setAdminUser(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await mgmtFetch<{ id: number; url: string }>("/management/media/upload", {
          method: "POST",
          body: JSON.stringify({
            filename: file.name,
            mime_type: file.type || "image/png",
            data_base64: String(reader.result || ""),
          }),
        });
        setNewModel((prev) => ({ ...prev, image_url: res.url }));
        showToast("Image uploaded to persistent storage.");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Upload failed.");
      }
    };
    reader.readAsDataURL(file);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080F1D] text-sm text-[#94A3B8]">
        Verifying FixSure Command Center session...
      </div>
    );
  }

  if (!adminUser || adminUser.role !== "super_admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080F1D] px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#C59B43]/30 bg-[#111D30] p-8 text-[#F1F5F9] shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#C59B43]">
                Confidential Owner Portal
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold">FIXSURE COMMAND CENTER</h1>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#C59B43]">
              <Lock className="h-5 w-5" />
            </div>
          </div>

          {loginNotice && (
            <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-3.5 py-2.5 text-xs text-emerald-200">
              {loginNotice}
            </div>
          )}
          {loginError && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-200">
              {loginError}
            </div>
          )}

          {recoveryMode === "none" && (
            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#94A3B8]">Administrator Email</label>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3.5 text-sm text-white focus:border-[#C59B43] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#94A3B8]">Password</label>
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3.5 text-sm text-white focus:border-[#C59B43] focus:outline-none"
                />
              </div>
              {requiresTotp && (
                <div className="space-y-2.5 rounded-xl border border-[#C59B43]/40 bg-[#080F1D] p-3.5">
                  <p className="text-xs font-bold text-[#C59B43]">Two-Factor Authentication</p>
                  <input
                    type="text"
                    maxLength={6}
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="6-digit Authenticator Code"
                    className="h-10 w-full rounded-lg border border-white/15 bg-[#111D30] px-3 text-sm tracking-widest text-white"
                  />
                  <input
                    type="text"
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="Or recovery code (XXXX-XXXX)"
                    className="h-9 w-full rounded-lg border border-white/15 bg-[#111D30] px-3 text-xs text-white"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={loginBusy}
                className="h-11 w-full rounded-xl bg-[#C59B43] text-sm font-bold text-[#080F1D] hover:bg-[#d6ad56] disabled:opacity-50"
              >
                {loginBusy ? "Authenticating..." : requiresTotp ? "Verify & Enter Command Center" : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => setRecoveryMode("forgot")}
                className="w-full text-center text-xs font-semibold text-[#94A3B8] hover:text-[#C59B43]"
              >
                Administrator Password Recovery
              </button>
            </form>
          )}

          {recoveryMode === "forgot" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginBusy(true);
                try {
                  await apiFetch("/management/password/forgot", {
                    method: "POST",
                    body: JSON.stringify({ email: loginEmail.trim() }),
                  });
                  setRecoveryMode("reset");
                  setLoginNotice("If the administrator email matches, a recovery OTP was sent.");
                } finally {
                  setLoginBusy(false);
                }
              }}
              className="mt-6 space-y-3"
            >
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="Administrator email"
                className="h-11 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3.5 text-sm text-white"
              />
              <div className="flex gap-2">
                <button type="submit" className="h-10 flex-1 rounded-xl bg-[#C59B43] text-xs font-bold text-[#080F1D]">
                  Send Recovery OTP
                </button>
                <button type="button" onClick={() => setRecoveryMode("none")} className="h-10 rounded-xl border border-white/15 px-4 text-xs">
                  Back
                </button>
              </div>
            </form>
          )}

          {recoveryMode === "reset" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLoginBusy(true);
                try {
                  await apiFetch("/management/password/reset", {
                    method: "POST",
                    body: JSON.stringify({
                      email: loginEmail.trim(),
                      otp: resetOtp.trim(),
                      totp_or_recovery: resetTotp.trim() || null,
                      new_password: resetNewPw,
                    }),
                  });
                  setRecoveryMode("none");
                  setLoginNotice("Password updated. Sign in now.");
                } catch (err) {
                  setLoginError(err instanceof Error ? err.message : "Reset failed.");
                } finally {
                  setLoginBusy(false);
                }
              }}
              className="mt-6 space-y-3"
            >
              <input type="text" required maxLength={6} value={resetOtp} onChange={(e) => setResetOtp(e.target.value)} placeholder="6-digit OTP" className="h-10 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3 text-sm text-white" />
              <input type="text" value={resetTotp} onChange={(e) => setResetTotp(e.target.value)} placeholder="2FA or Recovery Code (if enabled)" className="h-10 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3 text-sm text-white" />
              <input type="password" required value={resetNewPw} onChange={(e) => setResetNewPw(e.target.value)} placeholder="New strong password" className="h-10 w-full rounded-xl border border-white/15 bg-[#080F1D] px-3 text-sm text-white" />
              <button type="submit" className="h-10 w-full rounded-xl bg-[#C59B43] text-xs font-bold text-[#080F1D]">Reset Password</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const shellBg = darkMode ? "bg-[#080F1D] text-[#F1F5F9]" : "bg-[#F9F8F6] text-[#0B1F3A]";
  const cardCls = darkMode
    ? "rounded-xl border border-white/10 bg-[#111D30] p-5"
    : "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  const subText = darkMode ? "text-[#94A3B8]" : "text-slate-500";
  const inputCls = darkMode
    ? "h-9 rounded-lg border border-white/15 bg-[#080F1D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#C59B43] focus:outline-none"
    : "h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-navy-900 focus:border-[#163E7A] focus:outline-none";

  const kpis = cmdOverview?.kpis || {};
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  const allNavItems = NAV_GROUPS.flatMap((g) => g.items);
  const activeItem = allNavItems.find((i) => i.id === section);

  return (
    <div className={`min-h-screen ${shellBg}`}>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#C59B43]/50 bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-24 px-4" onClick={() => setCmdOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl border border-[#C59B43]/40 bg-[#111D30] p-4 text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-white/10 pb-3">
              <Search className="h-4 w-4 text-[#C59B43]" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module (e.g., Health, Finance, Tickets, Visitors)..."
                className="w-full bg-transparent text-sm text-white outline-none"
              />
            </div>
            <div className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {allNavItems
                .filter((i) => i.label.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    onClick={() => {
                      setSection(i.id);
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold hover:bg-white/10"
                  >
                    <i.icon className="h-4 w-4 text-[#C59B43]" />
                    <span>{i.label}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Enterprise Collapsible Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/10 bg-[#0B1F3A] text-white transition-all lg:static ${
            sidebarCollapsed ? "lg:w-16" : "lg:w-64"
          } ${mobileNavOpen ? "w-64 translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
            {!sidebarCollapsed && (
              <div>
                <div className="text-base font-extrabold tracking-tight">
                  Fix<span className="text-[#C59B43]">Sure</span>
                </div>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#C59B43]">
                  Admin Control Center
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="hidden rounded-lg p-1 text-slate-300 hover:bg-white/10 lg:block"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <button type="button" onClick={() => setMobileNavOpen(false)} className="lg:hidden">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-2.5">
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group}>
                {!sidebarCollapsed && (
                  <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-[0.18em] text-[#94A3B8]">
                    {grp.group}
                  </p>
                )}
                <div className="space-y-0.5">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => {
                          setSection(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                          active
                            ? "bg-[#C59B43] font-bold text-[#080F1D]"
                            : "text-slate-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 p-3">
            {!sidebarCollapsed && (
              <div className="mb-2.5">
                <p className="truncate text-xs font-bold text-white">{adminUser.name || "Chetan Vinod Yadav"}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C59B43]">
                  Super Admin · Business Owner
                </p>
                <p className="truncate text-[10px] text-slate-400">{adminUser.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              {!sidebarCollapsed && <span>Sign Out</span>}
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar: Breadcrumbs, Search, Date Filter, Notifications, Theme */}
          <header className={`sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${darkMode ? "border-white/10 bg-[#080F1D]/95" : "border-slate-200 bg-white/95"} backdrop-blur`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-lg border border-white/15 p-1.5 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="text-xs">
                <span className={subText}>FixSure Admin Control Center / </span>
                <span className="font-bold">{activeItem?.label}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-bold text-[#C59B43] hover:bg-[#111D30]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>View Website</span>
              </a>
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${darkMode ? "border-white/15 bg-[#111D30] text-[#94A3B8]" : "border-slate-300 bg-slate-50 text-slate-600"}`}
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Command Palette</span>
                <kbd className="rounded bg-black/20 px-1.5 text-[10px]">Ctrl+K</kbd>
              </button>

              <select
                value={dateDays}
                onChange={(e) => setDateDays(Number(e.target.value))}
                className={inputCls}
                aria-label="Global date range"
              >
                <option value={1}>Today / 24h</option>
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
                <option value={365}>Last 365 days</option>
              </select>

              <button
                type="button"
                onClick={() => setSection("security")}
                className="relative rounded-lg border border-white/15 p-2 hover:border-[#C59B43]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4 text-[#C59B43]" />
                {unreadNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((v) => !v)}
                className="rounded-lg border border-white/15 p-2 hover:border-[#C59B43]"
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="h-4 w-4 text-[#C59B43]" /> : <Moon className="h-4 w-4 text-[#0B1F3A]" />}
              </button>

              <button
                type="button"
                onClick={loadAll}
                className="rounded-lg border border-white/15 p-2 hover:border-[#C59B43]"
                aria-label="Refresh"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 space-y-6 p-4 sm:p-6">
            {/* EXECUTIVE OVERVIEW */}
            {section === "overview" && (
              <div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                  {[
                    { label: "Page Views", val: kpis.total_visitors ?? 0 },
                    { label: "Unique Visitors", val: kpis.unique_visitors ?? 0, prev: kpis.prev_unique_visitors },
                    { label: "Active Sessions (5m)", val: kpis.active_sessions ?? 0 },
                    { label: "Total Customers", val: kpis.total_customers ?? 0 },
                    { label: "New Registrations", val: kpis.new_customers ?? 0, prev: kpis.prev_new_customers },
                    { label: "Verified Accounts", val: kpis.verified_customers ?? 0 },
                    { label: "Total Bookings", val: kpis.total_bookings ?? 0, prev: kpis.prev_bookings },
                    { label: "Today's Bookings", val: kpis.todays_bookings ?? 0 },
                    { label: "Pending Bookings", val: kpis.pending_bookings ?? 0 },
                    { label: "Active Repairs", val: kpis.active_repairs ?? 0 },
                    { label: "Completed Repairs", val: kpis.completed_repairs ?? 0 },
                    { label: "Cancelled Bookings", val: kpis.cancelled_bookings ?? 0 },
                    { label: "Open Tickets", val: kpis.open_support_tickets ?? 0 },
                    { label: "Urgent Tickets", val: kpis.urgent_support_tickets ?? 0 },
                    { label: "Unread Enquiries", val: kpis.unread_enquiries ?? 0 },
                    { label: "Active Corp. Leads", val: kpis.active_corporate_leads ?? 0 },
                    { label: "Recorded Revenue", val: formatINR(kpis.recorded_revenue_inr ?? 0) },
                    { label: "Outstanding", val: formatINR(kpis.outstanding_payments_inr ?? 0) },
                    { label: "Conversion Rate", val: `${kpis.conversion_rate_pct ?? 0}%` },
                    { label: "Avg Booking Value", val: formatINR(kpis.avg_booking_value_inr ?? 0) },
                  ].map((k) => (
                    <div key={k.label} className={cardCls}>
                      <p className={`text-[11px] font-medium ${subText}`}>{k.label}</p>
                      <p className="mt-1 font-display text-xl font-bold">{k.val}</p>
                      {typeof k.prev === "number" && (
                        <p className={`mt-1 text-[10px] ${subText}`}>Prev period: {k.prev}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className={cardCls}>
                    <h2 className="font-display text-sm font-bold">Conversion Funnel ({dateDays}d)</h2>
                    <div className="mt-4 space-y-3">
                      {(cmdOverview?.funnel || []).map((step: any) => {
                        const maxVal = Math.max(1, ...(cmdOverview?.funnel || []).map((s: any) => s.count));
                        const pct = Math.round((step.count / maxVal) * 100);
                        return (
                          <div key={step.stage} className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span>{step.stage}</span>
                              <span className="font-bold text-[#C59B43]">{step.count}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/10">
                              <div className="h-full bg-[#C59B43]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={cardCls}>
                    <h2 className="font-display text-sm font-bold">Booking Status &amp; Popular Devices</h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
                      <div className="space-y-2">
                        <p className={`font-bold uppercase ${subText}`}>Statuses</p>
                        {(cmdOverview?.booking_status_distribution || []).map((s: any) => (
                          <div key={s.status} className="flex justify-between border-b border-white/10 pb-1">
                            <span className="capitalize">{s.status.replace(/_/g, " ")}</span>
                            <span className="font-bold">{s.count}</span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2">
                        <p className={`font-bold uppercase ${subText}`}>Top Devices</p>
                        {(legacyOverview?.popular_devices || []).map((d: any) => (
                          <div key={d.name} className="flex justify-between border-b border-white/10 pb-1">
                            <span className="truncate">{d.name}</span>
                            <span className="font-bold">{d.bookings}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* BUSINESS ANALYTICS */}
            {section === "analytics" && analytics && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="font-display text-lg font-bold">Daily Booking &amp; Revenue Trends ({dateDays}d)</h2>
                  <a href={`${API_BASE}/management/analytics/export`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </a>
                </div>
                <div className={cardCls}>
                  <div className="space-y-2 text-xs">
                    {(analytics.daily_series || []).length === 0 ? (
                      <p className={subText}>No booking activity in this period.</p>
                    ) : (
                      analytics.daily_series.map((d: any) => (
                        <div key={d.date} className="grid grid-cols-4 border-b border-white/10 py-2">
                          <span className="font-mono">{d.date}</span>
                          <span>{d.bookings} bookings</span>
                          <span>{d.completed} completed</span>
                          <span className="text-right font-bold text-[#C59B43]">{formatINR(d.collected_inr)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* WEBSITE ANALYTICS */}
            {section === "visitors" && visitorAnalytics && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Total Sessions</p><p className="mt-1 text-2xl font-bold">{visitorAnalytics.total_sessions}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Page Views</p><p className="mt-1 text-2xl font-bold">{visitorAnalytics.page_views}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Avg Session Duration</p><p className="mt-1 text-2xl font-bold">{visitorAnalytics.avg_session_duration_sec}s</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Unique Visitors</p><p className="mt-1 text-2xl font-bold">{visitorAnalytics.unique_visitors}</p></div>
                </div>
                <div className="grid gap-4 md:grid-cols-3 text-xs">
                  {[
                    { title: "Most Visited Pages", rows: visitorAnalytics.top_pages },
                    { title: "Traffic Sources / Referrers", rows: visitorAnalytics.referrers },
                    { title: "Devices & Browsers", rows: [...(visitorAnalytics.devices || []), ...(visitorAnalytics.browsers || [])] },
                  ].map((blk) => (
                    <div key={blk.title} className={cardCls}>
                      <h3 className="mb-3 font-bold text-[#C59B43]">{blk.title}</h3>
                      <div className="space-y-1.5">
                        {(blk.rows || []).map((r: any, idx: number) => (
                          <div key={idx} className="flex justify-between border-b border-white/10 pb-1">
                            <span className="truncate">{r.name}</span>
                            <span className="font-bold">{r.count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LIVE VISITORS */}
            {section === "live" && liveVisitors && (
              <div className={cardCls}>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                    <h2 className="font-display text-base font-bold">
                      Active Sessions (Last {liveVisitors.window_minutes} mins): {liveVisitors.active_count}
                    </h2>
                  </div>
                  <span className={`text-xs ${subText}`}>
                    Updated: {new Date(liveVisitors.refreshed_at).toLocaleTimeString()}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  {(liveVisitors.sessions || []).length === 0 ? (
                    <p className={subText}>No active visitor sessions in the last 5 minutes.</p>
                  ) : (
                    liveVisitors.sessions.map((s: any) => (
                      <div key={s.session_id} className="flex flex-wrap justify-between gap-2 border-b border-white/10 py-2">
                        <span className="font-mono text-[#C59B43]">{s.session_id}</span>
                        <span>{s.current_page}</span>
                        <span className={subText}>{s.device_type} · {s.referrer} · {s.authenticated ? "Signed In" : "Guest"}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ACTIVITY TIMELINE */}
            {section === "activity" && (
              <div className={cardCls}>
                <h2 className="font-display text-base font-bold">Live Business Activity Timeline</h2>
                <div className="mt-4 space-y-2 text-xs">
                  {activityFeed.length === 0 ? (
                    <p className={subText}>No recorded business activity events yet.</p>
                  ) : (
                    activityFeed.map((ev) => (
                      <div key={ev.id} className="flex flex-wrap justify-between gap-2 border-b border-white/10 py-2">
                        <div>
                          <span className="rounded bg-[#C59B43]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C59B43]">{ev.event_type}</span>
                          <span className="ml-2 font-semibold">{ev.actor_label}</span>
                          <span className={`ml-2 ${subText}`}>{ev.entity_type} #{ev.entity_ref}</span>
                        </div>
                        <span className={subText}>{new Date(ev.created_at).toLocaleString()}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* CUSTOMERS CRM */}
            {section === "customers" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-7">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="Search customers..."
                      className={`${inputCls} flex-1`}
                    />
                    <a href={`${API_BASE}/management/customers/export`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-[#C59B43] px-3 py-2 text-xs font-bold text-[#080F1D]">
                      <Download className="h-3.5 w-3.5" /> CSV
                    </a>
                  </div>
                  <div className="space-y-2">
                    {customers
                      .filter((c) => !customerSearch.trim() || JSON.stringify(c).toLowerCase().includes(customerSearch.toLowerCase()))
                      .map((c) => (
                        <div key={c.id} className={`${cardCls} flex flex-wrap items-center justify-between gap-2`}>
                          <button
                            type="button"
                            onClick={async () => {
                              const det = await mgmtFetch<any>(`/management/customers/${c.id}/detail`);
                              setSelectedCustomer(det);
                            }}
                            className="text-left"
                          >
                            <p className="text-sm font-bold hover:text-[#C59B43]">{c.name || "Unnamed"} · {c.email || "No email"}</p>
                            <p className={`text-xs ${subText}`}>{c.phone} · Bookings: {c.bookings_count} · Verified: {c.email_verified ? "Yes" : "No"}</p>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await mgmtFetch(`/management/customers/${c.id}/status`, {
                                method: "PATCH",
                                body: JSON.stringify({ is_active: !c.is_active }),
                              });
                              loadAll();
                            }}
                            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${c.is_active ? "bg-red-500/20 text-red-300" : "bg-emerald-500/20 text-emerald-300"}`}
                          >
                            {c.is_active ? "Suspend" : "Reactivate"}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="lg:col-span-5">
                  {selectedCustomer ? (
                    <div className={cardCls}>
                      <h3 className="font-display text-base font-bold text-[#C59B43]">{selectedCustomer.profile.name}</h3>
                      <p className={`text-xs ${subText}`}>{selectedCustomer.profile.email} · {selectedCustomer.profile.phone}</p>
                      <p className="mt-2 text-sm font-bold">Lifetime Value: {formatINR(selectedCustomer.profile.lifetime_value_inr)}</p>
                      <div className="mt-4 space-y-2 text-xs">
                        <p className="font-bold">Bookings ({selectedCustomer.bookings.length})</p>
                        {selectedCustomer.bookings.map((b: any) => (
                          <div key={b.booking_code} className="flex justify-between border-b border-white/10 pb-1">
                            <span>{b.booking_code} · {b.device_model_name}</span>
                            <span>{formatINR(b.total_inr)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className={`${cardCls} text-center text-xs ${subText}`}>Select a customer to view full intelligence profile.</div>
                  )}
                </div>
              </div>
            )}

            {/* SUPPORT TICKETS HELPDESK */}
            {section === "tickets" && (
              <div className="space-y-4">
                {ticketStats && (
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className={cardCls}><p className={`text-xs ${subText}`}>Total Tickets</p><p className="text-xl font-bold">{ticketStats.total_tickets}</p></div>
                    <div className={cardCls}><p className={`text-xs ${subText}`}>Open Tickets</p><p className="text-xl font-bold">{ticketStats.open_tickets}</p></div>
                    <div className={cardCls}><p className={`text-xs ${subText}`}>Avg First Response</p><p className="text-xl font-bold">{ticketStats.avg_first_response_mins}m</p></div>
                    <div className={cardCls}><p className={`text-xs ${subText}`}>Avg Resolution</p><p className="text-xl font-bold">{ticketStats.avg_resolution_mins}m</p></div>
                  </div>
                )}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="space-y-2 lg:col-span-5">
                    {tickets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTicket(t)}
                        className={`${cardCls} w-full text-left ${selectedTicket?.id === t.id ? "border-[#C59B43]" : ""}`}
                      >
                        <div className="flex justify-between text-xs">
                          <span className="font-mono font-bold text-[#C59B43]">{t.ticket_code}</span>
                          <span className="uppercase">{t.priority} · {t.status}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold">{t.subject}</p>
                        <p className={`text-xs ${subText}`}>{t.customer_name} · {t.category}</p>
                      </button>
                    ))}
                  </div>
                  <div className="lg:col-span-7">
                    {selectedTicket ? (
                      <div className={`${cardCls} space-y-4`}>
                        <div className="flex flex-wrap justify-between gap-2 border-b border-white/10 pb-3">
                          <div>
                            <span className="font-mono text-xs text-[#C59B43]">{selectedTicket.ticket_code}</span>
                            <h3 className="font-display text-lg font-bold">{selectedTicket.subject}</h3>
                          </div>
                          <select
                            value={selectedTicket.status}
                            onChange={async (e) => {
                              await mgmtFetch(`/management/tickets/${selectedTicket.ticket_code}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: e.target.value }),
                              });
                              showToast("Ticket status updated.");
                              loadAll();
                            }}
                            className={inputCls}
                          >
                            {["new", "open", "in_progress", "awaiting_customer", "resolved", "closed"].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div className="max-h-64 space-y-2 overflow-y-auto text-xs">
                          {(selectedTicket.messages || []).map((m: any) => (
                            <div key={m.id} className={`rounded-lg p-3 ${m.is_internal_note ? "border border-amber-500/40 bg-amber-950/30" : "bg-white/5"}`}>
                              <p className="font-bold text-[#C59B43]">
                                {m.is_internal_note ? "INTERNAL NOTE" : m.sender_role} · {new Date(m.created_at).toLocaleString()}
                              </p>
                              <p className="mt-1">{m.body}</p>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            await mgmtFetch(`/management/tickets/${selectedTicket.ticket_code}/reply`, {
                              method: "POST",
                              body: JSON.stringify({ body: ticketReplyText, is_internal_note: ticketInternal }),
                            });
                            setTicketReplyText("");
                            showToast(ticketInternal ? "Internal note saved." : "Reply sent to customer.");
                            loadAll();
                          }}
                          className="space-y-2"
                        >
                          <textarea
                            rows={3}
                            required
                            value={ticketReplyText}
                            onChange={(e) => setTicketReplyText(e.target.value)}
                            placeholder="Write reply or internal note..."
                            className="w-full rounded-lg border border-white/15 bg-[#080F1D] p-3 text-xs text-white"
                          />
                          <div className="flex items-center justify-between">
                            <label className="flex items-center gap-2 text-xs">
                              <input type="checkbox" checked={ticketInternal} onChange={(e) => setTicketInternal(e.target.checked)} />
                              <span>Internal Admin Note (hidden from customer)</span>
                            </label>
                            <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">
                              {ticketInternal ? "Save Note" : "Send Reply"}
                            </button>
                          </div>
                        </form>
                      </div>
                    ) : (
                      <div className={`${cardCls} text-center text-xs ${subText}`}>Select a support ticket to view conversation.</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ENQUIRIES & B2B LEADS */}
            {(section === "enquiries" || section === "leads") && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  {enquiries
                    .filter((e) => (section === "leads" ? e.is_corporate : true))
                    .map((enq) => (
                      <button
                        key={enq.id}
                        type="button"
                        onClick={() => {
                          setSelectedEnquiry(enq);
                          setReplySubject(`Re: FixSure Enquiry ${enq.reference_code}`);
                          if (!enq.is_read) {
                            mgmtFetch(`/management/enquiries/${enq.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ is_read: true }),
                            }).then(loadAll);
                          }
                        }}
                        className={`${cardCls} w-full text-left ${selectedEnquiry?.id === enq.id ? "border-[#C59B43]" : ""}`}
                      >
                        <div className="flex justify-between text-xs">
                          <span className="font-mono font-bold text-[#C59B43]">{enq.reference_code}</span>
                          <span>{section === "leads" ? enq.lead_stage : enq.status}</span>
                        </div>
                        <p className="mt-1 text-sm font-bold">{enq.company_name || enq.name}</p>
                        <p className={`text-xs ${subText}`}>{enq.enquiry_type} · {enq.email}</p>
                      </button>
                    ))}
                </div>
                <div className="lg:col-span-7">
                  {selectedEnquiry ? (
                    <div className={`${cardCls} space-y-4`}>
                      <div className="flex justify-between">
                        <div>
                          <span className="font-mono text-xs text-[#C59B43]">{selectedEnquiry.reference_code}</span>
                          <h3 className="font-display text-lg font-bold">{selectedEnquiry.name}</h3>
                          <p className={`text-xs ${subText}`}>{selectedEnquiry.email} {selectedEnquiry.phone || ""}</p>
                        </div>
                        <select
                          value={section === "leads" ? selectedEnquiry.lead_stage : selectedEnquiry.status}
                          onChange={async (e) => {
                            await mgmtFetch(`/management/enquiries/${selectedEnquiry.id}`, {
                              method: "PATCH",
                              body: JSON.stringify(section === "leads" ? { lead_stage: e.target.value } : { status: e.target.value }),
                            });
                            showToast("Updated.");
                            loadAll();
                          }}
                          className={inputCls}
                        >
                          {(section === "leads"
                            ? ["new_lead", "contacted", "requirements_collected", "quotation_sent", "negotiation", "converted", "closed"]
                            : ["new", "in_progress", "replied", "resolved", "archived"]
                          ).map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <p className="rounded-lg bg-white/5 p-3 text-xs">{selectedEnquiry.message}</p>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await mgmtFetch(`/management/enquiries/${selectedEnquiry.id}/reply`, {
                            method: "POST",
                            body: JSON.stringify({ subject: replySubject, body: replyBody }),
                          });
                          setReplyBody("");
                          showToast("Reply sent via Gmail SMTP.");
                          loadAll();
                        }}
                        className="space-y-2"
                      >
                        <input type="text" required value={replySubject} onChange={(e) => setReplySubject(e.target.value)} className={`${inputCls} w-full`} />
                        <textarea rows={3} required value={replyBody} onChange={(e) => setReplyBody(e.target.value)} placeholder="Reply..." className="w-full rounded-lg border border-white/15 bg-[#080F1D] p-3 text-xs text-white" />
                        <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">
                          <Send className="h-3.5 w-3.5" /> Send Reply
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className={`${cardCls} text-center text-xs ${subText}`}>Select an enquiry to view and reply.</div>
                  )}
                </div>
              </div>
            )}

            {/* BOOKINGS */}
            {section === "bookings" && (
              <div className="space-y-4">
                <input
                  type="text"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search booking code, customer, phone..."
                  className={`${inputCls} w-full max-w-md`}
                />
                <div className="space-y-2">
                  {bookings
                    .filter((b) => !bookingSearch.trim() || JSON.stringify(b).toLowerCase().includes(bookingSearch.toLowerCase()))
                    .map((b) => (
                      <div key={b.id} className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
                        <div>
                          <span className="font-mono text-sm font-bold text-[#C59B43]">{b.booking_code}</span>
                          <span className="ml-2 text-xs font-semibold">{b.device_model_name} · {b.customer_name}</span>
                          <p className={`text-xs ${subText}`}>{b.repair_date} · {b.repair_time_label} · {formatINR(b.total_inr)} ({b.payment_status})</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <select
                            value={b.status}
                            onChange={async (e) => {
                              await mgmtFetch(`/management/bookings/${b.booking_code}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: e.target.value }),
                              });
                              showToast("Booking updated.");
                              loadAll();
                            }}
                            className={inputCls}
                          >
                            {["pending", "confirmed", "assigned", "on_the_way", "in_progress", "completed", "cancelled", "rescheduled"].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <a href={`${API_BASE}/management/bookings/${b.booking_code}/invoice`} target="_blank" rel="noreferrer" className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold hover:border-[#C59B43]">
                            Invoice
                          </a>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* DEVICE CATALOG */}
            {section === "catalog" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/brands", {
                      method: "POST",
                      body: JSON.stringify({ ...newBrand, logo_key: newBrand.slug }),
                    });
                    setNewBrand({ name: "", slug: "" });
                    showToast("Brand created.");
                    loadAll();
                  }}
                  className={`${cardCls} space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Add Brand</h3>
                  <input type="text" required value={newBrand.name} onChange={(e) => setNewBrand({ name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} placeholder="Brand Name" className={`${inputCls} w-full`} />
                  <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Create Brand</button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/models", { method: "POST", body: JSON.stringify(newModel) });
                    setNewModel({ ...newModel, name: "", slug: "", image_url: "" });
                    showToast("Device model published.");
                    loadAll();
                  }}
                  className={`${cardCls} space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Publish Device Model ({models.length} total)</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={newModel.category_id} onChange={(e) => setNewModel({ ...newModel, category_id: Number(e.target.value) })} className={inputCls}>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={newModel.brand_id} onChange={(e) => setNewModel({ ...newModel, brand_id: Number(e.target.value) })} className={inputCls}>
                      {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                  <input type="text" required value={newModel.name} onChange={(e) => setNewModel({ ...newModel, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} placeholder="Model Name" className={`${inputCls} w-full`} />
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5 text-[#C59B43]" />
                    <span>Upload Device Image</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                  <button type="submit" className="ml-2 rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Publish Model</button>
                </form>

                {/* Manage Published / Draft / Archived Models */}
                <div className={`${cardCls} lg:col-span-2 space-y-3`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold">All Device Models ({models.length})</h3>
                    <a
                      href={`${API_BASE}/management/models/export/csv`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:border-[#C59B43]"
                    >
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </a>
                  </div>
                  <div className="max-h-96 space-y-2 overflow-y-auto">
                    {models.slice(0, 60).map((m) => (
                      <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/20 px-3 py-2 text-xs">
                        <div>
                          <span className="font-bold">{m.name}</span>
                          <span className={`ml-2 ${subText}`}>{m.brand_name} · {m.category_name}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={m.publish_status || "published"}
                            onChange={async (e) => {
                              await mgmtFetch(`/management/models/${m.id}/status`, {
                                method: "PATCH",
                                body: JSON.stringify({ publish_status: e.target.value }),
                              });
                              showToast(`Model status set to ${e.target.value}.`);
                              loadAll();
                            }}
                            className={inputCls}
                          >
                            <option value="published">published</option>
                            <option value="draft">draft</option>
                            <option value="archived">archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              await mgmtFetch(`/management/models/${m.id}/duplicate`, { method: "POST" });
                              showToast("Model duplicated as draft.");
                              loadAll();
                            }}
                            className="rounded-lg border border-slate-300/30 px-2.5 py-1 text-[11px] font-semibold hover:border-[#C59B43]"
                          >
                            Duplicate
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SERVICES & PRICING */}
            {section === "services" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/issues", { method: "POST", body: JSON.stringify(newIssue) });
                    setNewIssue({ ...newIssue, name: "", slug: "" });
                    showToast("Repair service added.");
                    loadAll();
                  }}
                  className={`${cardCls} space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Add Repair Service</h3>
                  <input type="text" required value={newIssue.name} onChange={(e) => setNewIssue({ ...newIssue, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-") })} placeholder="Service Name" className={`${inputCls} w-full`} />
                  <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Create Service</button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/prices", {
                      method: "POST",
                      body: JSON.stringify({
                        device_model_id: Number(priceForm.device_model_id),
                        repair_issue_id: Number(priceForm.repair_issue_id),
                        mrp_inr: Number(priceForm.mrp_inr),
                        sale_price_inr: Number(priceForm.sale_price_inr),
                      }),
                    });
                    showToast("Price published.");
                    loadAll();
                  }}
                  className={`${cardCls} space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Set Device-Specific Price</h3>
                  <select value={priceForm.device_model_id} onChange={(e) => setPriceForm({ ...priceForm, device_model_id: Number(e.target.value) })} className={`${inputCls} w-full`}>
                    {models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <select value={priceForm.repair_issue_id} onChange={(e) => setPriceForm({ ...priceForm, repair_issue_id: Number(e.target.value) })} className={`${inputCls} w-full`}>
                    {issues.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={priceForm.mrp_inr} onChange={(e) => setPriceForm({ ...priceForm, mrp_inr: e.target.value })} placeholder="MRP INR" className={inputCls} />
                    <input type="number" value={priceForm.sale_price_inr} onChange={(e) => setPriceForm({ ...priceForm, sale_price_inr: e.target.value })} placeholder="Sale INR" className={inputCls} />
                  </div>
                  <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Publish Price</button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await mgmtFetch<{ updated_count: number }>("/management/issues/bulk-price-update", {
                      method: "POST",
                      body: JSON.stringify({
                        percent_change: Number(bulkPrice.percent_change) || null,
                        flat_delta_inr: Number(bulkPrice.flat_delta_inr) || null,
                      }),
                    });
                    showToast(`Updated ${res.updated_count} price entries.`);
                    loadAll();
                  }}
                  className={`${cardCls} lg:col-span-2 space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Bulk Price Adjustment</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input type="number" step="0.5" value={bulkPrice.percent_change} onChange={(e) => setBulkPrice({ ...bulkPrice, percent_change: e.target.value })} placeholder="Percent % (e.g. 5 or -10)" className={inputCls} />
                    <input type="number" value={bulkPrice.flat_delta_inr} onChange={(e) => setBulkPrice({ ...bulkPrice, flat_delta_inr: e.target.value })} placeholder="Flat Delta INR (e.g. 200)" className={inputCls} />
                  </div>
                  <button type="submit" className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-bold text-[#C59B43]">Apply Bulk Update</button>
                </form>
              </div>
            )}

            {/* SPARE PARTS & INVENTORY */}
            {section === "inventory" && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Total SKUs</p><p className="mt-1 text-2xl font-bold">{inventoryData.total_skus}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Low Stock Alerts</p><p className="mt-1 text-2xl font-bold text-amber-500">{inventoryData.low_stock_count}</p></div>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/inventory", {
                      method: "POST",
                      body: JSON.stringify({
                        ...newPart,
                        purchase_cost_inr: Number(newPart.purchase_cost_inr || 0),
                        selling_price_inr: Number(newPart.selling_price_inr || 0),
                        available_stock: Number(newPart.available_stock || 0),
                        low_stock_threshold: Number(newPart.low_stock_threshold || 5),
                      }),
                    });
                    setNewPart({ name: "", sku: "", part_category: "Display", supplier_name: "", purchase_cost_inr: "0", selling_price_inr: "0", available_stock: "0", low_stock_threshold: "5" });
                    showToast("Spare part added to inventory.");
                    loadAll();
                  }}
                  className={`${cardCls} grid gap-2 sm:grid-cols-4`}
                >
                  <input type="text" required value={newPart.name} onChange={(e) => setNewPart({ ...newPart, name: e.target.value })} placeholder="Part Name" className={inputCls} />
                  <input type="text" required value={newPart.sku} onChange={(e) => setNewPart({ ...newPart, sku: e.target.value })} placeholder="SKU (e.g. IP15-OLED)" className={inputCls} />
                  <input type="number" value={newPart.available_stock} onChange={(e) => setNewPart({ ...newPart, available_stock: e.target.value })} placeholder="Stock Qty" className={inputCls} />
                  <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Add Spare Part</button>
                </form>
                <div className="space-y-2">
                  {inventoryData.items.map((p) => (
                    <div key={p.id} className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
                      <div>
                        <span className="font-mono text-xs font-bold text-[#C59B43]">{p.sku}</span>
                        <span className="ml-2 text-sm font-bold">{p.name}</span>
                        <p className={`text-xs ${subText}`}>Available: <strong>{p.available_stock}</strong> · Threshold: {p.low_stock_threshold} {p.is_low_stock ? "· LOW STOCK" : ""}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={async () => { await mgmtFetch(`/management/inventory/${p.id}/adjust`, { method: "POST", body: JSON.stringify({ delta: 1, reason: "Manual restock +1" }) }); showToast("Stock +1"); loadAll(); }} className="rounded-lg border border-slate-300/30 px-3 py-1 text-xs font-semibold">+1</button>
                        <button type="button" onClick={async () => { await mgmtFetch(`/management/inventory/${p.id}/adjust`, { method: "POST", body: JSON.stringify({ delta: -1, reason: "Manual usage -1" }) }); showToast("Stock -1"); loadAll(); }} className="rounded-lg border border-slate-300/30 px-3 py-1 text-xs font-semibold">-1</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WEBSITE FEATURE CONTROL */}
            {section === "features" && (
              <div className={`${cardCls} space-y-4`}>
                <h2 className="font-display text-base font-bold">Website Feature Control (Reauthentication Required)</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(featureFlags).map(([k, v]) => (
                    <label key={k} className="flex items-center justify-between rounded-lg border border-slate-300/30 px-3 py-2 text-xs">
                      <span className="font-semibold capitalize">{k.replace(/_/g, " ")}</span>
                      <input type="checkbox" checked={Boolean(v)} onChange={(e) => setFeatureFlags({ ...featureFlags, [k]: e.target.checked })} />
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input type="password" value={featurePassword} onChange={(e) => setFeaturePassword(e.target.value)} placeholder="Confirm owner password to save" className={`${inputCls} w-64`} />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await mgmtFetch("/management/features", {
                          method: "PUT",
                          body: JSON.stringify({ flags: featureFlags, current_password: featurePassword }),
                        });
                        setFeaturePassword("");
                        showToast("Feature flags updated.");
                        loadAll();
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : "Failed to save feature flags.");
                      }
                    }}
                    className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                  >
                    Save Feature Settings
                  </button>
                </div>
              </div>
            )}

            {/* TECHNICIANS */}
            {section === "technicians" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mgmtFetch("/management/technicians", { method: "POST", body: JSON.stringify(newTech) });
                    setNewTech({ ...newTech, name: "", phone: "", employee_code: "" });
                    showToast("Technician added.");
                    loadAll();
                  }}
                  className={`${cardCls} space-y-3`}
                >
                  <h3 className="font-display text-sm font-bold">Add Technician</h3>
                  <input type="text" required value={newTech.name} onChange={(e) => setNewTech({ ...newTech, name: e.target.value })} placeholder="Name" className={`${inputCls} w-full`} />
                  <input type="tel" required value={newTech.phone} onChange={(e) => setNewTech({ ...newTech, phone: e.target.value })} placeholder="Mobile" className={`${inputCls} w-full`} />
                  <input type="text" required value={newTech.employee_code} onChange={(e) => setNewTech({ ...newTech, employee_code: e.target.value })} placeholder="Employee Code" className={`${inputCls} w-full`} />
                  <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Add Technician</button>
                </form>
                <div className="space-y-2">
                  {technicians.map((t) => (
                    <div key={t.id} className={cardCls}>
                      <p className="text-sm font-bold">{t.name} ({t.employee_code})</p>
                      <p className={`text-xs ${subText}`}>{t.city_name} · {t.specialties} · Jobs: {t.completed_jobs_count}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WARRANTIES */}
            {section === "warranties" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {warranties.map((w, i) => (
                  <div key={i} className={cardCls}>
                    <div className="flex justify-between text-xs">
                      <span className="font-mono font-bold text-[#C59B43]">{w.booking_code}</span>
                      <span>{w.is_active ? "Active" : "Expired"}</span>
                    </div>
                    <p className="mt-1 font-bold">{w.device_model_name} — {w.issue_name}</p>
                    <p className={`text-xs ${subText}`}>{w.customer_name} · Expires {w.expires_on}</p>
                  </div>
                ))}
              </div>
            )}

            {/* FINANCE */}
            {section === "finance" && finance && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Estimated Value</p><p className="mt-1 text-xl font-bold">{formatINR(finance.estimated_booking_value_inr)}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Collected Revenue</p><p className="mt-1 text-xl font-bold text-emerald-400">{formatINR(finance.collected_revenue_inr)}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Outstanding</p><p className="mt-1 text-xl font-bold text-amber-400">{formatINR(finance.outstanding_payments_inr)}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Discounts</p><p className="mt-1 text-xl font-bold">{formatINR(finance.total_discounts_inr)}</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Refunds</p><p className="mt-1 text-xl font-bold text-red-400">{formatINR(finance.total_refunds_inr)}</p></div>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await mgmtFetch("/management/finance/expenses", {
                        method: "POST",
                        body: JSON.stringify({ ...newExpense, amount_inr: Number(newExpense.amount_inr) }),
                      });
                      setNewExpense({ ...newExpense, description: "", amount_inr: "" });
                      showToast("Expense recorded.");
                      loadAll();
                    }}
                    className={`${cardCls} space-y-3`}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-sm font-bold">Record Actual Expense (Total: {formatINR(expensesData.total_expenses_inr)})</h3>
                      <a href={`${API_BASE}/management/finance/export/csv`} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#C59B43] underline">Export CSV</a>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input type="text" required value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })} placeholder="Category" className={inputCls} />
                      <input type="number" required value={newExpense.amount_inr} onChange={(e) => setNewExpense({ ...newExpense, amount_inr: e.target.value })} placeholder="Amount INR" className={inputCls} />
                    </div>
                    <input type="text" required value={newExpense.description} onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })} placeholder="Description" className={`${inputCls} w-full`} />
                    <button type="submit" className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]">Record Expense</button>
                  </form>
                  <div className={cardCls}>
                    <h3 className="mb-2 font-display text-sm font-bold">Recent Recorded Expenses</h3>
                    <div className="space-y-1.5 text-xs">
                      {expensesData.items.slice(0, 8).map((ex) => (
                        <div key={ex.id} className="flex justify-between border-b border-slate-200/20 py-1">
                          <span>{ex.category} · {ex.description}</span>
                          <span className="font-bold">{formatINR(ex.amount_inr)}</span>
                        </div>
                      ))}
                      {expensesData.items.length === 0 && <p className={subText}>No recorded expenses yet. Net profit is only calculated once actual costs are recorded.</p>}
                    </div>
                  </div>
                </div>
                <div className={cardCls}>
                  <h3 className="mb-3 font-display text-sm font-bold">Revenue by Device Category</h3>
                  <div className="space-y-2 text-xs">
                    {(finance.revenue_by_category || []).map((c: any) => (
                      <div key={c.category} className="flex justify-between border-b border-white/10 pb-1">
                        <span>{c.category}</span>
                        <span className="font-bold text-[#C59B43]">{formatINR(c.amount_inr)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CMS */}
            {section === "cms" && (
              <div className="space-y-6">
                <div className={`${cardCls} space-y-3`}>
                  <h3 className="font-display text-sm font-bold">Announcement Banner</h3>
                  <div className="flex flex-wrap gap-3">
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={announcementEnabled} onChange={(e) => setAnnouncementEnabled(e.target.checked)} /> Enabled</label>
                    <input type="text" value={announcementText} onChange={(e) => setAnnouncementText(e.target.value)} className={`${inputCls} flex-1`} />
                    <button
                      type="button"
                      onClick={async () => {
                        await mgmtFetch("/management/cms", {
                          method: "PUT",
                          body: JSON.stringify({ key: "announcement", value_json: { enabled: announcementEnabled, text: announcementText } }),
                        });
                        showToast("Announcement published.");
                      }}
                      className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                    >
                      Publish
                    </button>
                  </div>
                </div>
                <div className={`${cardCls} space-y-3`}>
                  <h3 className="font-display text-sm font-bold">Homepage FAQs (JSON)</h3>
                  <textarea rows={8} value={faqJsonText} onChange={(e) => setFaqJsonText(e.target.value)} className="w-full rounded-lg border border-white/15 bg-[#080F1D] p-3 font-mono text-xs text-white" />
                  <button
                    type="button"
                    onClick={async () => {
                      const items = JSON.parse(faqJsonText);
                      await mgmtFetch("/management/cms", {
                        method: "PUT",
                        body: JSON.stringify({ key: "faqs", value_json: { items } }),
                      });
                      showToast("FAQs published.");
                    }}
                    className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                  >
                    Publish FAQs
                  </button>
                </div>

                {/* Homepage Media & Brand Films Manager */}
                <div className={`${cardCls} space-y-3`}>
                  <h3 className="font-display text-sm font-bold">Homepage Media &amp; Brand Films</h3>
                  <p className={`text-xs ${subText}`}>
                    Configure hero video/poster sources, brand commercial MP4/WebVTT captions, autoplay, and section copy without modifying code.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input type="text" value={homepageMedia.hero_poster_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, hero_poster_url: e.target.value })} placeholder="Hero Poster URL" className={inputCls} />
                    <input type="text" value={homepageMedia.hero_video_desktop_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, hero_video_desktop_url: e.target.value })} placeholder="Hero Desktop MP4 URL" className={inputCls} />
                    <input type="text" value={homepageMedia.hero_video_mobile_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, hero_video_mobile_url: e.target.value })} placeholder="Hero Mobile MP4 URL" className={inputCls} />
                    <input type="text" value={homepageMedia.hero_video_webm_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, hero_video_webm_url: e.target.value })} placeholder="Hero WebM URL" className={inputCls} />
                    <input type="text" value={homepageMedia.brand_film_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_url: e.target.value })} placeholder="Brand Film 60s MP4 URL" className={inputCls} />
                    <input type="text" value={homepageMedia.brand_film_thumbnail_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_thumbnail_url: e.target.value })} placeholder="Brand Film Thumbnail URL" className={inputCls} />
                    <input type="text" value={homepageMedia.brand_film_vtt_url} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_vtt_url: e.target.value })} placeholder="WebVTT Captions URL" className={inputCls} />
                    <input type="text" value={homepageMedia.brand_film_heading} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_heading: e.target.value })} placeholder="Section Heading" className={inputCls} />
                  </div>
                  <input type="text" value={homepageMedia.brand_film_description} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_description: e.target.value })} placeholder="Section Description" className={`${inputCls} w-full`} />
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={homepageMedia.hero_autoplay} onChange={(e) => setHomepageMedia({ ...homepageMedia, hero_autoplay: e.target.checked })} />
                      <span>Hero Autoplay</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={homepageMedia.brand_film_enabled} onChange={(e) => setHomepageMedia({ ...homepageMedia, brand_film_enabled: e.target.checked })} />
                      <span>Show Brand Film Section</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await mgmtFetch("/management/cms", {
                        method: "PUT",
                        body: JSON.stringify({ key: "homepage_media", value_json: homepageMedia }),
                      });
                      showToast("Homepage media configuration published.");
                      loadAll();
                    }}
                    className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                  >
                    Publish Homepage Media
                  </button>
                </div>

                <div className={`${cardCls} space-y-3`}>
                  <h3 className="font-display text-sm font-bold">Interactive Repair Experience &amp; Support Widget</h3>
                  <p className={`text-xs ${subText}`}>
                    Manage the Before/After restoration slider, images, default split, Restore Device animation, CTA, and global mobile/desktop support widget visibility.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input type="text" value={interactiveRepair.eyebrow} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, eyebrow: e.target.value })} placeholder="Section Eyebrow" className={inputCls} />
                    <input type="text" value={interactiveRepair.heading} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, heading: e.target.value })} placeholder="Section Heading" className={inputCls} />
                    <input type="text" value={interactiveRepair.before_image_url} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, before_image_url: e.target.value })} placeholder="Before (Damaged) Image URL" className={inputCls} />
                    <input type="text" value={interactiveRepair.after_image_url} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, after_image_url: e.target.value })} placeholder="After (Restored) Image URL" className={inputCls} />
                    <input type="text" value={interactiveRepair.cta_text} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, cta_text: e.target.value })} placeholder="Primary CTA Text" className={inputCls} />
                    <input type="text" value={interactiveRepair.cta_href} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, cta_href: e.target.value })} placeholder="Primary CTA Route (e.g. /book)" className={inputCls} />
                  </div>
                  <input type="text" value={interactiveRepair.description} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, description: e.target.value })} placeholder="Section Description" className={`${inputCls} w-full`} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex items-center gap-2 text-xs">
                      <span>Default Split (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={interactiveRepair.default_slider_position}
                        onChange={(e) =>
                          setInteractiveRepair({
                            ...interactiveRepair,
                            default_slider_position: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          })
                        }
                        className={`${inputCls} w-24`}
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={interactiveRepair.enabled} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, enabled: e.target.checked })} />
                      <span>Show Interactive Repair Section</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={interactiveRepair.restore_animation_enabled} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, restore_animation_enabled: e.target.checked })} />
                      <span>Enable Restore Device Animation</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={interactiveRepair.support_widget_enabled} onChange={(e) => setInteractiveRepair({ ...interactiveRepair, support_widget_enabled: e.target.checked })} />
                      <span>Enable Floating Support Widget</span>
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await mgmtFetch("/management/cms", {
                        method: "PUT",
                        body: JSON.stringify({ key: "interactive_repair", value_json: interactiveRepair }),
                      });
                      showToast("Interactive repair experience published.");
                      loadAll();
                    }}
                    className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                  >
                    Publish Interactive Repair Settings
                  </button>
                </div>

                <div className={`${cardCls} space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold">Website Motion &amp; Experience Studio</h3>
                    <button
                      type="button"
                      onClick={async () => {
                        const emergency = { ...websiteExperience, emergency_disable_all: true, animations_enabled: false, intro_enabled: false };
                        setWebsiteExperience(emergency);
                        await mgmtFetch("/management/cms", {
                          method: "PUT",
                          body: JSON.stringify({ key: "website_experience", value_json: emergency }),
                        });
                        showToast("Emergency motion kill-switch activated.");
                        loadAll();
                      }}
                      className="rounded-lg border border-red-400/50 bg-red-500/10 px-3 py-1.5 text-[11px] font-bold text-red-300"
                    >
                      Emergency Disable All Animations
                    </button>
                  </div>
                  <p className={`text-xs ${subText}`}>
                    Control cinematic opening intro, hero copy, video/poster URLs, animation intensity, Hardware Explorer, and section visibility.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={websiteExperience.intro_enabled} onChange={(e) => setWebsiteExperience({ ...websiteExperience, intro_enabled: e.target.checked })} />
                      <span>Enable Opening Intro</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <span>Duration (ms)</span>
                      <input
                        type="number"
                        min={1500}
                        max={3500}
                        step={100}
                        value={websiteExperience.intro_duration_ms}
                        onChange={(e) => setWebsiteExperience({ ...websiteExperience, intro_duration_ms: Math.max(1500, Math.min(3500, Number(e.target.value) || 2400)) })}
                        className={`${inputCls} w-24`}
                      />
                    </label>
                    <select
                      value={websiteExperience.intro_frequency}
                      onChange={(e) => setWebsiteExperience({ ...websiteExperience, intro_frequency: e.target.value })}
                      className={inputCls}
                    >
                      <option value="once_per_session">Intro: Once Per Session</option>
                      <option value="always">Intro: Every Visit</option>
                      <option value="off">Intro: Off</option>
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input type="text" value={websiteExperience.hero_eyebrow} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_eyebrow: e.target.value })} placeholder="Hero Eyebrow" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_cta_text} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_cta_text: e.target.value })} placeholder="Hero Primary CTA Text" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_headline_primary} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_headline_primary: e.target.value })} placeholder="Hero Headline" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_headline_accent} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_headline_accent: e.target.value })} placeholder="Hero Accent Headline" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_poster_url} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_poster_url: e.target.value })} placeholder="Hero Poster URL" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_video_desktop_url} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_video_desktop_url: e.target.value })} placeholder="Hero Desktop Video URL (optional)" className={inputCls} />
                    <input type="text" value={websiteExperience.hero_video_mobile_url} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_video_mobile_url: e.target.value })} placeholder="Hero Mobile Video URL (optional)" className={inputCls} />
                    <select
                      value={websiteExperience.animation_intensity}
                      onChange={(e) => setWebsiteExperience({ ...websiteExperience, animation_intensity: e.target.value })}
                      className={inputCls}
                    >
                      <option value="subtle">Animation Intensity: Subtle</option>
                      <option value="balanced">Animation Intensity: Balanced</option>
                      <option value="cinematic">Animation Intensity: Cinematic</option>
                    </select>
                  </div>
                  <input type="text" value={websiteExperience.hero_description} onChange={(e) => setWebsiteExperience({ ...websiteExperience, hero_description: e.target.value })} placeholder="Hero Supporting Description" className={`${inputCls} w-full`} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={websiteExperience.hardware_explorer.heading}
                      onChange={(e) =>
                        setWebsiteExperience({
                          ...websiteExperience,
                          hardware_explorer: { ...websiteExperience.hardware_explorer, heading: e.target.value },
                        })
                      }
                      placeholder="Hardware Explorer Heading"
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={websiteExperience.hardware_explorer.description}
                      onChange={(e) =>
                        setWebsiteExperience({
                          ...websiteExperience,
                          hardware_explorer: { ...websiteExperience.hardware_explorer, description: e.target.value },
                        })
                      }
                      placeholder="Hardware Explorer Description"
                      className={inputCls}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={websiteExperience.animations_enabled} onChange={(e) => setWebsiteExperience({ ...websiteExperience, animations_enabled: e.target.checked })} />
                      <span>Enable Cinematic Animations</span>
                    </label>
                    {websiteExperience.section_order.map((secKey) => (
                      <label key={secKey} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={websiteExperience.section_visibility[secKey] !== false}
                          onChange={(e) =>
                            setWebsiteExperience({
                              ...websiteExperience,
                              section_visibility: { ...websiteExperience.section_visibility, [secKey]: e.target.checked },
                            })
                          }
                        />
                        <span className="capitalize">{secKey.replace(/_/g, " ")}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const prevSnapshot = cmsData?.website_experience;
                        const nextVal = { ...websiteExperience, emergency_disable_all: false };
                        await mgmtFetch("/management/cms", {
                          method: "PUT",
                          body: JSON.stringify({
                            key: "website_experience",
                            value_json: { ...nextVal, previous_snapshot: prevSnapshot || null },
                          }),
                        });
                        showToast("Website Motion Studio published.");
                        loadAll();
                      }}
                      className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                    >
                      Publish Website Motion Studio
                    </button>
                    {cmsData?.website_experience?.previous_snapshot && (
                      <button
                        type="button"
                        onClick={async () => {
                          const prev = cmsData.website_experience.previous_snapshot;
                          await mgmtFetch("/management/cms", {
                            method: "PUT",
                            body: JSON.stringify({ key: "website_experience", value_json: prev }),
                          });
                          setWebsiteExperience((curr) => ({ ...curr, ...prev }));
                          showToast("Rolled back to previous Website Motion configuration.");
                          loadAll();
                        }}
                        className="rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold"
                      >
                        Rollback
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const defaults = {
                          intro_enabled: true,
                          intro_duration_ms: 2400,
                          intro_frequency: "once_per_session",
                          emergency_disable_all: false,
                          hero_eyebrow: "PRECISION. CONVENIENCE. CARE.",
                          hero_headline_primary: "Life doesn't stop when your phone breaks.",
                          hero_headline_accent: "Neither do we.",
                          hero_description: "Professional device repairs, delivered directly to your doorstep.",
                          hero_cta_text: "Book My Repair",
                          hero_poster_url: "/media/fixsure-hero-poster.webp",
                          hero_video_desktop_url: "",
                          hero_video_mobile_url: "",
                          animations_enabled: true,
                          animation_intensity: "balanced",
                          hardware_explorer: {
                            enabled: true,
                            eyebrow: "EXPLORE YOUR DEVICE",
                            heading: "Precision Hardware Explorer",
                            description: "Inspect internal smartphone components, common failure symptoms, and applicable FixSure repair services.",
                          },
                          section_order: ["hero", "device_categories", "before_after", "hardware_explorer", "brands_showcase", "brand_film", "craftsmanship", "faq_contact"],
                          section_visibility: { hero: true, device_categories: true, before_after: true, hardware_explorer: true, brands_showcase: true, brand_film: true, craftsmanship: true, faq_contact: true },
                        };
                        setWebsiteExperience(defaults);
                        await mgmtFetch("/management/cms", {
                          method: "PUT",
                          body: JSON.stringify({ key: "website_experience", value_json: defaults }),
                        });
                        showToast("Website Motion Studio reset to defaults.");
                        loadAll();
                      }}
                      className="rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold"
                    >
                      Reset to Default
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SYSTEM HEALTH, DB & SMTP */}
            {section === "health" && sysHealth && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-4">
                  <div className={cardCls}><p className={`text-xs ${subText}`}>Measured Uptime</p><p className="mt-1 text-2xl font-bold text-emerald-400">{sysHealth.measured_uptime_pct}%</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>DB Query Latency</p><p className="mt-1 text-2xl font-bold">{sysHealth.database.query_latency_ms} ms</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>API P95 Latency (24h)</p><p className="mt-1 text-2xl font-bold">{sysPerf?.p95_latency_ms ?? 0} ms</p></div>
                  <div className={cardCls}><p className={`text-xs ${subText}`}>HTTP 5xx Error Rate</p><p className="mt-1 text-2xl font-bold">{sysPerf?.error_rate_pct ?? 0}%</p></div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {(sysHealth.services || []).map((svc: any) => (
                    <div key={svc.name} className={cardCls}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{svc.name}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          svc.status === "operational" ? "bg-emerald-500/20 text-emerald-300" :
                          svc.status === "degraded" ? "bg-amber-500/20 text-amber-300" :
                          "bg-red-500/20 text-red-300"
                        }`}>
                          {svc.status}
                        </span>
                      </div>
                      <p className={`mt-2 text-xs ${subText}`}>
                        {svc.latency_ms !== null && svc.latency_ms !== undefined ? `Latency: ${svc.latency_ms} ms` : ""} {svc.details || ""}
                      </p>
                    </div>
                  ))}
                </div>

                <div className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
                  <div className="text-xs">
                    <p className="font-bold">Database &amp; SMTP Diagnostics</p>
                    <p className={subText}>Alembic Revision: {sysHealth.database.alembic_revision} · Requests (24h): {sysPerf?.requests_24h ?? 0}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await mgmtFetch<{ recipient: string }>("/management/system/test-email", { method: "POST" });
                      showToast(`SMTP test accepted for ${res.recipient}`);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                  >
                    <Mail className="h-3.5 w-3.5" /> Send Admin Test Email
                  </button>
                </div>
              </div>
            )}

            {/* ERROR MONITORING */}
            {section === "errors" && (
              <div className={cardCls}>
                <h2 className="mb-3 font-display text-base font-bold">Application Error Events</h2>
                <div className="space-y-2 text-xs">
                  {errorsList.length === 0 ? (
                    <p className={subText}>No unhandled application errors recorded.</p>
                  ) : (
                    errorsList.map((er) => (
                      <div key={er.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 py-2">
                        <div>
                          <span className="font-mono text-[#C59B43]">{er.correlation_id}</span>
                          <span className="ml-2 font-bold">{er.category}</span>
                          <p className={subText}>{er.summary}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await mgmtFetch(`/management/errors/${er.id}`, {
                              method: "PATCH",
                              body: JSON.stringify({ status: er.status === "resolved" ? "open" : "resolved" }),
                            });
                            loadAll();
                          }}
                          className="rounded border border-white/15 px-2.5 py-1 font-semibold"
                        >
                          {er.status === "resolved" ? "Resolved" : "Mark Resolved"}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SECURITY & 2FA */}
            {section === "security" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div className={`${cardCls} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold">Notifications ({unreadNotifs} unread)</h2>
                    <button
                      type="button"
                      onClick={async () => {
                        await mgmtFetch("/management/notifications/read-all", { method: "POST" });
                        loadAll();
                      }}
                      className="text-xs font-semibold text-[#C59B43]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                    {notifications.map((n) => (
                      <div key={n.id} className={`rounded-lg border p-3 ${n.is_read ? "border-white/5 opacity-60" : "border-[#C59B43]/50 bg-[#080F1D]"}`}>
                        <p className="font-bold">{n.title}</p>
                        <p className={subText}>{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`${cardCls} space-y-4`}>
                  <h2 className="font-display text-sm font-bold">
                    Security Operations · 2FA: {secStatus?.totp_enabled ? "Enabled" : "Not Enabled"}
                  </h2>
                  <p className={`text-xs ${subText}`}>
                    Rate Limits (429): {securityEvents?.rate_limit_events ?? 0} · Unauthorized (401/403): {securityEvents?.unauthorized_attempts ?? 0}
                  </p>
                  {!totpSetup ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await mgmtFetch<{ secret: string; otpauth_uri: string }>("/management/totp/setup", { method: "POST" });
                        setTotpSetup(res);
                      }}
                      className="rounded-lg bg-[#C59B43] px-4 py-2 text-xs font-bold text-[#080F1D]"
                    >
                      {secStatus?.totp_enabled ? "Rotate TOTP Secret" : "Setup Authenticator App (TOTP)"}
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-lg bg-[#080F1D] p-3 text-xs">
                      <p className="font-mono font-bold text-[#C59B43]">{totpSetup.secret}</p>
                      <div className="flex gap-2">
                        <input type="text" maxLength={6} value={totpVerifyCode} onChange={(e) => setTotpVerifyCode(e.target.value)} placeholder="6-digit code" className={`${inputCls} flex-1`} />
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await mgmtFetch<{ recovery_codes: string[]; access_token?: string }>("/management/totp/enable", {
                              method: "POST",
                              body: JSON.stringify({ code: totpVerifyCode }),
                            });
                            if (res.access_token) setStoredToken(res.access_token);
                            setNewRecoveryCodes(res.recovery_codes);
                            setTotpSetup(null);
                            showToast("Two-factor authentication enabled.");
                            loadAll();
                          }}
                          className="rounded-lg bg-[#C59B43] px-3 font-bold text-[#080F1D]"
                        >
                          Enable
                        </button>
                      </div>
                    </div>
                  )}
                  {newRecoveryCodes.length > 0 && (
                    <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/50 p-3 text-xs font-mono">
                      {newRecoveryCodes.join(" · ")}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await mgmtFetch("/management/sessions/revoke-all", { method: "POST" });
                      handleLogout();
                    }}
                    className="rounded-lg border border-red-500/40 px-4 py-2 text-xs font-bold text-red-300"
                  >
                    Revoke All Admin Sessions
                  </button>
                </div>
              </div>
            )}

            {/* AUDIT LOGS */}
            {section === "audit" && (
              <div className={cardCls}>
                <h2 className="mb-3 font-display text-base font-bold">Immutable Administrator Audit Logs</h2>
                <div className="space-y-2 text-xs">
                  {audits.map((a) => (
                    <div key={a.id} className="flex justify-between border-b border-white/10 py-2">
                      <span><strong className="text-[#C59B43]">{a.action}</strong> · {a.entity_type} #{a.entity_id}</span>
                      <span className={subText}>{new Date(a.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DEPLOYMENT INFO */}
            {section === "deployment" && sysVercel && (
              <div className={cardCls}>
                <h2 className="mb-3 font-display text-base font-bold">Deployment &amp; Runtime Information</h2>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div><span className={subText}>Platform:</span> <strong>{sysVercel.platform}</strong></div>
                  <div><span className={subText}>Environment:</span> <strong>{sysVercel.environment}</strong></div>
                  <div><span className={subText}>Deployment URL:</span> <strong>{sysVercel.deployment_url}</strong></div>
                  <div><span className={subText}>Git Commit:</span> <strong className="font-mono">{sysVercel.git_commit_sha}</strong></div>
                  <div><span className={subText}>Region:</span> <strong>{sysVercel.region}</strong></div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
