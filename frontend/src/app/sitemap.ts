import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://fixsure.in";
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.startsWith("http")
    ? process.env.NEXT_PUBLIC_API_URL
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}/api/v1`
      : "http://127.0.0.1:8000/api/v1";

async function safeFetchJson<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    "",
    "/about-us",
    "/pricing",
    "/contact",
    "/faq",
    "/blogs",
    "/iphone-repair",
    "/screen-replacement",
    "/track",
    "/privacy-policy",
    "/terms-conditions",
    "/warranty-policy",
    "/refund-policy",
  ];

  const [categories, brands, models, blogs] = await Promise.all([
    safeFetchJson<Array<{ slug: string }>>("/catalog/categories", []),
    safeFetchJson<Array<{ slug: string }>>("/catalog/brands", []),
    safeFetchJson<Array<{ slug: string }>>("/catalog/models?limit=200", []),
    safeFetchJson<Array<{ slug: string }>>("/content/blogs", []),
  ]);

  const now = new Date();
  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : 0.7,
  }));

  for (const c of categories) {
    entries.push({ url: `${SITE_URL}/repair/${c.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const b of brands) {
    entries.push({ url: `${SITE_URL}/repair-brand/${b.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const m of models) {
    entries.push({ url: `${SITE_URL}/brand-issues/${m.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const p of blogs) {
    entries.push({ url: `${SITE_URL}/blogs/${p.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  }

  return entries;
}
