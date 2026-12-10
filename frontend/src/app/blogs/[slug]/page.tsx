"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface BlogPostDetail {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  category: string;
  cover_image_url?: string | null;
  video_url?: string | null;
}

export default function BlogDetailPage() {
  const params = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostDetail | null>(null);

  useEffect(() => {
    apiFetch<BlogPostDetail>(`/content/blogs/${encodeURIComponent(params.slug)}`)
      .then(setPost)
      .catch(() => setPost(null));
  }, [params.slug]);

  if (!post) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-slate-500">Loading article...</div>;
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/blogs" className="inline-flex items-center gap-1.5 text-xs font-semibold text-royal-700 hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Articles</span>
      </Link>
      <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-card">
        {post.video_url ? (
          <div className="bg-[#080F1C]">
            <video
              controls
              playsInline
              preload="metadata"
              poster={post.cover_image_url || undefined}
              className="aspect-video w-full object-cover"
            >
              <source src={post.video_url} type="video/mp4" />
            </video>
          </div>
        ) : post.cover_image_url ? (
          <div className="aspect-[16/9] w-full overflow-hidden bg-[#080F1C]">
            <img src={post.cover_image_url} alt={post.title} className="h-full w-full object-cover" />
          </div>
        ) : null}

        <div className="p-6 sm:p-10">
          <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-navy-900">
            {post.category}
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            {post.title}
          </h1>
          <p className="mt-3 text-base font-medium text-slate-600">{post.excerpt}</p>
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-6 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
            {post.content_md}
          </div>
        </div>
      </div>
    </article>
  );
}
