import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#071426",
          900: "#0B1F3A",
          800: "#122C50",
        },
        royal: {
          700: "#163E7A",
          600: "#1E4E9A",
          500: "#2563EB",
        },
        gold: {
          600: "#A9812D",
          500: "#C59B43",
          400: "#D4AF37",
          100: "#F7F1E3",
        },
        ivory: "#F9F8F6",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11, 31, 58, 0.04), 0 0 0 1px #E4E7EC",
        "card-hover": "0 14px 30px -10px rgba(11, 31, 58, 0.12), 0 0 0 1px rgba(197, 155, 67, 0.45)",
        nav: "0 8px 24px -8px rgba(11, 31, 58, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
