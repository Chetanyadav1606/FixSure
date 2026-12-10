import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/management", "/technician", "/dashboard", "/checkout"],
    },
    sitemap: "https://fixsure.in/sitemap.xml",
  };
}
