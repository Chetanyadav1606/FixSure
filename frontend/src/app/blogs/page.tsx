"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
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
          Device Care Guides & Articles
        </h1>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blogs/${post.slug}`}
            className="group flex flex-col justify-between rounded-2xl bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-card-hover"
          >
            <div>
              <span className="inline-block rounded-full bg-gold-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-navy-900">
                {post.category}
              </span>
              <h2 className="mt-4 font-display text-lg font-bold text-navy-900 group-hover:text-royal-700">
                {post.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
            </div>
            <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-royal-700">
              <span>Read Article</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
