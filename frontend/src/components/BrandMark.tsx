import React from "react";
import { Laptop, Smartphone, Tablet, Watch } from "lucide-react";

export function BrandBadge({
  slug,
  name,
  logoUrl,
  variant = "light",
}: {
  slug: string;
  name: string;
  logoUrl?: string | null;
  variant?: "light" | "dark";
}) {
  const s = slug.toLowerCase();
  const textInk = variant === "dark" ? "text-white" : "text-navy-900";

  if (logoUrl) {
    return (
      <div className="flex h-12 items-center justify-center">
        <img src={logoUrl} alt={`${name} logo`} className="h-9 w-auto max-w-[96px] object-contain" />
      </div>
    );
  }

  if (s === "apple") {
    return (
      <div className={`flex h-12 items-center justify-center ${textInk}`}>
        <svg viewBox="0 0 24 24" className="h-8 w-8 fill-current" aria-hidden="true">
          <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
        </svg>
      </div>
    );
  }

  if (s === "google") {
    return (
      <div className="flex h-12 items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
        </svg>
      </div>
    );
  }

  if (s === "oneplus") {
    return (
      <div className="flex h-12 items-center justify-center">
        <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
          <rect x="4" y="6" width="24" height="24" rx="2" stroke="#EB0028" strokeWidth="2.6" fill="none" />
          <path d="M16 12v12m0-12-3 2" stroke="#EB0028" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 4v8M24 8h8" stroke="#EB0028" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (s === "xiaomi") {
    return (
      <div className="flex h-12 items-center justify-center">
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#FF6900] text-xs font-extrabold tracking-tight text-white shadow-sm">
          mi
        </div>
      </div>
    );
  }

  if (s === "motorola") {
    return (
      <div className={`flex h-12 items-center justify-center ${textInk}`}>
        <svg viewBox="0 0 36 36" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="15" stroke="currentColor" strokeWidth="2" />
          <path d="M10.5 25L14.5 11L18 20L21.5 11L25.5 25" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (s === "samsung") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="rounded-full bg-[#1428A0] px-3 py-1 font-display text-[11px] font-extrabold tracking-[0.14em] text-white">
          SAMSUNG
        </span>
      </div>
    );
  }

  if (s === "nothing") {
    return (
      <div className={`flex h-12 items-center justify-center ${textInk}`}>
        <span className="font-mono text-xs font-bold uppercase tracking-[0.22em]">
          NOTHING
        </span>
      </div>
    );
  }

  if (s === "nokia") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-sm font-black uppercase tracking-[0.16em] text-[#005AFF]">
          NOKIA
        </span>
      </div>
    );
  }

  if (s === "vivo") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-base font-bold lowercase tracking-wide text-[#415FFF]">
          vivo
        </span>
      </div>
    );
  }

  if (s === "oppo") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-base font-bold lowercase tracking-wider text-[#008C45]">
          oppo
        </span>
      </div>
    );
  }

  if (s === "realme") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="rounded-md bg-[#FFC915] px-2.5 py-0.5 font-display text-xs font-extrabold lowercase tracking-wide text-navy-950">
          realme
        </span>
      </div>
    );
  }

  if (s === "poco") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-sm font-black uppercase tracking-[0.12em] text-[#FFD400] drop-shadow-sm">
          POCO
        </span>
      </div>
    );
  }

  if (s === "iqoo") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-sm font-black tracking-[0.08em] text-[#F59E0B]">
          iQOO
        </span>
      </div>
    );
  }

  if (s === "huawei") {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-[#CF0A2C]">
          HUAWEI
        </span>
      </div>
    );
  }

  if (s === "asus") {
    return (
      <div className={`flex h-12 items-center justify-center ${textInk}`}>
        <span className="font-display text-sm font-black uppercase tracking-[0.18em]">
          ASUS
        </span>
      </div>
    );
  }

  const styledBadges: Record<string, { text: string; cls: string }> = {
    redmi: { text: "Redmi", cls: "font-display text-sm font-extrabold tracking-tight text-[#FF6900]" },
    cmf: { text: "CMF", cls: "rounded bg-[#FF5722] px-2.5 py-0.5 font-mono text-xs font-bold tracking-[0.18em] text-white" },
    honor: { text: "HONOR", cls: `font-display text-xs font-extrabold tracking-[0.2em] ${textInk}` },
    hmd: { text: "HMD", cls: `font-display text-sm font-black tracking-[0.18em] ${textInk}` },
    sony: { text: "SONY", cls: `font-serif text-sm font-bold tracking-[0.22em] ${textInk}` },
    lenovo: { text: "Lenovo", cls: "rounded bg-[#E2231A] px-2.5 py-0.5 font-display text-xs font-bold tracking-wide text-white" },
    tecno: { text: "TECNO", cls: "font-display text-xs font-black tracking-[0.18em] text-[#0057E7]" },
    infinix: { text: "Infinix", cls: "font-display text-sm font-extrabold tracking-tight text-[#00A859]" },
    itel: { text: "itel", cls: "font-display text-base font-black lowercase tracking-wide text-[#E60012]" },
    lava: { text: "LAVA", cls: "font-display text-sm font-black tracking-[0.18em] text-[#D92D20]" },
    micromax: { text: "MICROMAX", cls: `font-display text-[11px] font-black tracking-[0.14em] ${textInk}` },
    dell: { text: "DELL", cls: "rounded-full border-2 border-[#007DB8] px-2.5 py-0.5 font-display text-xs font-black tracking-[0.12em] text-[#007DB8]" },
    hp: { text: "hp", cls: "flex h-8 w-8 items-center justify-center rounded-full bg-[#0096D6] font-display text-sm font-black italic text-white" },
    acer: { text: "acer", cls: "font-display text-base font-extrabold lowercase tracking-tight text-[#83B81A]" },
    msi: { text: "msi", cls: "font-display text-sm font-black uppercase tracking-[0.16em] text-[#D92D20]" },
    microsoft: { text: "Microsoft", cls: `font-display text-xs font-bold tracking-tight ${textInk}` },
    lg: { text: "LG", cls: "rounded-full border-2 border-[#A50034] px-2.5 py-0.5 font-display text-xs font-black text-[#A50034]" },
    garmin: { text: "GARMIN", cls: `font-display text-xs font-black tracking-[0.18em] ${textInk}` },
    amazfit: { text: "AMAZFIT", cls: "font-display text-[11px] font-extrabold tracking-[0.16em] text-[#F97316]" },
    noise: { text: "noise", cls: `font-display text-sm font-extrabold lowercase tracking-[0.14em] ${textInk}` },
    boat: { text: "boAt", cls: "font-display text-sm font-black tracking-tight text-[#E11D48]" },
    "fire-boltt": { text: "FIRE-BOLTT", cls: "font-display text-[10px] font-black tracking-[0.12em] text-[#EA580C]" },
    "other-brands": { text: "+ OTHER", cls: "rounded-full border border-[#C59B43]/60 px-2.5 py-0.5 font-display text-[10px] font-bold tracking-[0.14em] text-[#C59B43]" },
  };
  if (styledBadges[s]) {
    return (
      <div className="flex h-12 items-center justify-center">
        <span className={styledBadges[s].cls}>{styledBadges[s].text}</span>
      </div>
    );
  }

  return (
    <div className={`flex h-12 items-center justify-center ${textInk}`}>
      <span className="font-display text-xs font-extrabold uppercase tracking-[0.16em]">
        {name}
      </span>
    </div>
  );
}

export function CategoryVisual({ slug }: { slug: string }) {
  const baseClass = "h-9 w-9 text-navy-900 transition-transform duration-300 group-hover:scale-105";
  if (slug.includes("tablet")) return <Tablet className={baseClass} strokeWidth={1.6} />;
  if (slug.includes("macbook")) return <Laptop className={baseClass} strokeWidth={1.6} />;
  if (slug.includes("watch")) return <Watch className={baseClass} strokeWidth={1.6} />;
  return <Smartphone className={baseClass} strokeWidth={1.6} />;
}
