import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FixSure — Doorstep Electronics Repair",
    short_name: "FixSure",
    description:
      "Premium doorstep electronics repair for smartphones, tablets, MacBooks, and smartwatches.",
    start_url: "/",
    display: "standalone",
    background_color: "#F9F8F6",
    theme_color: "#0B1F3A",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/brand/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
