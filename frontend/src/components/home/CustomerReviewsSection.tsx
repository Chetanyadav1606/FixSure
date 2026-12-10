"use client";

import React, { useEffect, useState } from "react";
import { ImagePlus, Loader2, MessageSquarePlus, Star, Video, X } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ReviewMediaItem {
  url: string;
  kind: "image" | "video";
}

interface CustomerReviewItem {
  id: number;
  author_name: string;
  city?: string | null;
  device_name?: string | null;
  rating: number;
  title?: string | null;
  body: string;
  media_items?: ReviewMediaItem[] | null;
  created_at: string;
}

export function CustomerReviewsSection() {
  const [reviews, setReviews] = useState<CustomerReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [authorName, setAuthorName] = useState("");
  const [city, setCity] = useState("");
  const [deviceName, setDeviceName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mediaItems, setMediaItems] = useState<ReviewMediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadReviews = () => {
    setLoading(true);
    apiFetch<CustomerReviewItem[]>("/content/reviews")
      .then(setReviews)
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (mediaItems.length + files.length > 4) {
      setFeedback({ type: "err", text: "You can attach up to 4 photos or videos per review." });
      return;
    }
    setUploading(true);
    setFeedback(null);
    try {
      const uploaded: ReviewMediaItem[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/v1/content/reviews/media", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || "Upload failed.");
        }
        uploaded.push({ url: data.url, kind: data.kind });
      }
      setMediaItems((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not upload media.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authorName.trim().length < 2 || body.trim().length < 8) {
      setFeedback({ type: "err", text: "Please enter your name and at least 8 characters for your review." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await apiFetch<CustomerReviewItem>("/content/reviews", {
        method: "POST",
        body: JSON.stringify({
          author_name: authorName.trim(),
          city: city.trim() || null,
          device_name: deviceName.trim() || null,
          rating,
          title: title.trim() || null,
          body: body.trim(),
          media_items: mediaItems,
        }),
      });
      setReviews((prev) => [created, ...prev]);
      setAuthorName("");
      setCity("");
      setDeviceName("");
      setRating(5);
      setTitle("");
      setBody("");
      setMediaItems([]);
      setShowForm(false);
      setFeedback({ type: "ok", text: "Thank you! Your review has been published." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to publish review.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="customer-reviews" className="border-t border-slate-200/80 bg-[#F9F8F6] py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C59B43]">
              Customer Reviews &amp; Media
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              Share Your FixSure Experience
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Read genuine customer feedback or share photos and videos of your repaired device.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#0B1F3A] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#163E7A] sm:self-auto"
          >
            <MessageSquarePlus className="h-4 w-4 text-[#C59B43]" />
            <span>{showForm ? "Close Form" : "Write a Review"}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-5 rounded-2xl border px-4 py-3 text-xs font-medium ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A]">Your Name *</label>
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A]">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A]">Device &amp; Repair</label>
                <input
                  type="text"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="e.g. iPhone 15 Screen"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#0B1F3A]">Rating</span>
                <div className="mt-1 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5`}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating ? "fill-[#C59B43] text-[#C59B43]" : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="min-w-[220px] flex-1">
                <label className="block text-xs font-semibold text-[#0B1F3A]">Review Headline</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Summary of your experience"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B1F3A]">Your Review *</label>
              <textarea
                required
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share details about technician punctuality, repair quality, or doorstep service..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#C59B43] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#0B1F3A]/30 bg-[#F9F8F6] px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] transition hover:border-[#C59B43]">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#C59B43]" />
                  ) : (
                    <>
                      <ImagePlus className="h-4 w-4 text-[#C59B43]" />
                      <Video className="h-4 w-4 text-[#C59B43]" />
                    </>
                  )}
                  <span>{uploading ? "Uploading..." : "Add Photos or Videos (max 4)"}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-slate-500">JPG, PNG, WebP (up to 4 MB) or MP4/WebM (up to 10 MB)</span>
              </div>

              {mediaItems.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {mediaItems.map((m, i) => (
                    <div key={i} className="relative h-20 w-24 overflow-hidden rounded-xl border border-slate-200 bg-black">
                      {m.kind === "video" ? (
                        <video src={m.url} className="h-full w-full object-cover" />
                      ) : (
                        <img src={m.url} alt="Uploaded review attachment" className="h-full w-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => setMediaItems((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove attachment"
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || uploading}
                className="rounded-full bg-[#C59B43] px-6 py-2.5 text-xs font-bold text-[#080F1C] transition hover:bg-[#d8ae56] disabled:opacity-60"
              >
                {submitting ? "Publishing..." : "Publish Review"}
              </button>
            </div>
          </form>
        )}

        {/* Genuine Database Reviews List */}
        {loading ? (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-slate-200/70" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#0B1F3A]">No customer reviews published yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Had your device repaired with FixSure? Click &ldquo;Write a Review&rdquo; above to share your experience, photos, or video.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <article key={rev.id} className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < rev.rating ? "fill-[#C59B43] text-[#C59B43]" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(rev.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  {rev.title && (
                    <h3 className="mt-2.5 font-display text-base font-bold text-[#0B1F3A]">{rev.title}</h3>
                  )}
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{rev.body}</p>

                  {rev.media_items && rev.media_items.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {rev.media_items.map((m, idx) =>
                        m.kind === "video" ? (
                          <video
                            key={idx}
                            controls
                            playsInline
                            preload="metadata"
                            src={m.url}
                            className="aspect-video w-full rounded-xl bg-black object-cover"
                          />
                        ) : (
                          <img
                            key={idx}
                            src={m.url}
                            alt={`Customer review photo by ${rev.author_name}`}
                            className="aspect-video w-full rounded-xl object-cover"
                          />
                        )
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 text-xs">
                  <span className="font-bold text-[#0B1F3A]">{rev.author_name}</span>
                  {(rev.city || rev.device_name) && (
                    <span className="text-slate-500">
                      {" · "}
                      {[rev.device_name, rev.city].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
