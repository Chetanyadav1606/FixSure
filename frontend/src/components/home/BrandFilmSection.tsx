"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Film, Play, X } from "lucide-react";
import { useFixSure } from "@/context/FixSureContext";

export function BrandFilmSection() {
  const { siteConfig } = useFixSure();
  const [modalOpen, setModalOpen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const playBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const media = siteConfig?.homepage_media;
  const enabled = media?.brand_film_enabled !== false;
  const heading = media?.brand_film_heading || "From Broken to Better.";
  const description =
    media?.brand_film_description ||
    "Discover how FixSure brings professional device repair directly to your doorstep.";
  const ctaText = media?.brand_film_cta_text || "Book My Repair";
  const filmUrl = media?.brand_film_url || "/media/fixsure-brand-film-60s.mp4";
  const thumbUrl = media?.brand_film_thumbnail_url || "/media/fixsure-brand-film-thumbnail.webp";
  const vttUrl = media?.brand_film_vtt_url || "/media/fixsure-brand-film-en.vtt";

  useEffect(() => {
    const handler = () => {
      setVideoError(false);
      setModalOpen(true);
    };
    window.addEventListener("fixsure:open-brand-film", handler);
    return () => window.removeEventListener("fixsure:open-brand-film", handler);
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        playBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  if (!enabled) return null;

  return (
    <section id="brand-film" className="border-t border-slate-200/70 bg-[#0B1F3A] py-16 text-white lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        {/* Copy Column */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C59B43]/40 bg-[#C59B43]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C59B43]">
            <Film className="h-3.5 w-3.5" />
            <span>FixSure Brand Film · 0:48</span>
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
            {description}
          </p>
          <p className="mt-3 text-xs text-slate-400">
            Illustrative AI-generated brand story depicting FixSure&apos;s doorstep booking and precision repair workflow.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              ref={playBtnRef}
              type="button"
              onClick={() => {
                setVideoError(false);
                setModalOpen(true);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C59B43] px-5 text-xs font-bold text-[#080F1C] transition hover:bg-[#d9b25a]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play Brand Film</span>
            </button>
            <Link
              href="/repair/mobile-repair"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-xs font-semibold text-white transition hover:border-[#C59B43] hover:text-[#C59B43]"
            >
              <span>{ctaText}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Cinematic Widescreen Thumbnail */}
        <div className="lg:col-span-7">
          <button
            type="button"
            onClick={() => {
              setVideoError(false);
              setModalOpen(true);
            }}
            aria-label="Play FixSure Brand Film: From Broken to Better"
            className="group relative block w-full overflow-hidden rounded-2xl border border-[#C59B43]/40 bg-[#080F1C] shadow-2xl focus:outline-none focus:ring-2 focus:ring-[#C59B43]"
          >
            <img
              src={thumbUrl}
              alt="FixSure technician arriving at a customer's doorstep with precision toolkit"
              loading="lazy"
              className="aspect-video w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080F1C]/80 via-transparent to-transparent" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#C59B43] bg-[#080F1C]/85 text-[#C59B43] shadow-2xl transition group-hover:scale-110 group-hover:bg-[#C59B43] group-hover:text-[#080F1C]">
                <Play className="ml-0.5 h-6 w-6 fill-current" />
              </span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
              <span className="font-semibold">LIFE HAPPENS. FIXSURE FIXES.</span>
              <span className="rounded bg-[#080F1C]/85 px-2 py-0.5 font-mono text-[11px] text-[#C59B43]">
                00:48
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Accessible Modal Video Player */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="FixSure Brand Film Player"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => {
            setModalOpen(false);
            playBtnRef.current?.focus();
          }}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#C59B43]/40 bg-[#080F1C] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#C59B43]">
                  LIFE HAPPENS. FIXSURE FIXES.
                </p>
                <p className="text-[11px] text-slate-400">
                  Illustrative AI-generated brand commercial (fictional characters)
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  playBtnRef.current?.focus();
                }}
                aria-label="Close video player"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!videoError ? (
              <video
                controls
                autoPlay
                playsInline
                poster={thumbUrl}
                onError={() => setVideoError(true)}
                className="aspect-video w-full bg-black"
              >
                <source src={filmUrl} type="video/mp4" />
              </video>
            ) : (
              <div className="relative aspect-video w-full bg-[#080F1C]">
                <img
                  src={thumbUrl}
                  alt="FixSure brand film preview frame"
                  className="h-full w-full object-cover opacity-35"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <p className="text-sm font-bold text-[#C59B43]">
                    Brand Film Video File Pending Upload
                  </p>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-200">
                    The video source (<code className="text-[#C59B43]">{filmUrl}</code>) has not been uploaded yet. You can supply the rendered MP4 in{" "}
                    <code>public/media/</code> or configure a hosted video URL in{" "}
                    <strong>Admin Control Center → CMS &amp; Homepage Media</strong>.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
