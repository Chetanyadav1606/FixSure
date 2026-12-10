"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PlayCircle } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  cover_image_url?: string | null;
  video_url?: string | null;
  published_at?: string | null;
}

export default function BlogsPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    apiFetch<BlogPost[]>("/content/blogs").then(setPosts).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold-600">
          FixSure Editorial
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">
          Device Care Guides, Photos &amp; Repair Walkthroughs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Practical hardware guides, doorstep repair walkthrough videos, and transparent policy explainers from the FixSure engineering desk.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blogs/${post.slug}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            {post.cover_image_url && (
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#080F1C]">
                <img
                  src={post.cover_image_url}
                  alt={post.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {post.video_url && (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#080F1C]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#C59B43]">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Video Guide
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <span className="inline-block rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-900">
                  {post.category}
                </span>
                <h2 className="mt-3 font-display text-lg font-bold text-navy-900 group-hover:text-royal-700">
                  {post.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
              </div>
              <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-royal-700">
                <span>Read Article</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
