import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { FixSureProvider } from "@/context/FixSureContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CityModal } from "@/components/CityModal";
import { AuthModal } from "@/components/AuthModal";
import { FloatingConcierge } from "@/components/FloatingConcierge";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fixsure.in"),
  alternates: {
    canonical: "./",
  },
  title: "FixSure — Premium Doorstep Electronics Repair | We Come. We Fix. You Relax.",
  description:
    "Luxury-grade doorstep repair for iPhone, Android smartphones, iPads, MacBooks, and Smartwatches with transparent INR pricing.",
  openGraph: {
    title: "FixSure — Premium Doorstep Electronics Repair",
    description:
      "Fast. Reliable. Professional. Doorstep repair for smartphones, tablets, MacBooks, and smartwatches.",
    type: "website",
    siteName: "FixSure",
  },
  twitter: {
    card: "summary_large_image",
    title: "FixSure — Premium Doorstep Electronics Repair",
    description:
      "We Come. We Fix. You Relax. Doorstep device repair with transparent INR pricing.",
  },
  icons: {
    apple: "/brand/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "FixSure",
    url: "https://fixsure.in",
    telephone: "+91-9152613559",
    email: "support@fixsure.in",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Building No. 414, Near Siddhesh Hotel, Group No. 7, Tagore Nagar, Vikhroli (East)",
      addressLocality: "Mumbai",
      addressRegion: "MH",
      postalCode: "400083",
      addressCountry: "IN",
    },
  };

  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <FixSureProvider>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <CityModal />
          <AuthModal />
          <FloatingConcierge />
          <CookieConsentBanner />
          <AnalyticsTracker />
        </FixSureProvider>
      </body>
    </html>
  );
}
