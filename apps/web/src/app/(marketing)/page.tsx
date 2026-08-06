import type { Metadata } from "next";

import { siteConfig } from "@/config/site";
import { HomePage } from "@/features/marketing/home-page";

export const metadata: Metadata = {
  title: {
    absolute: `${siteConfig.name}, The safest way to share your daily commute`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name}, Safest daily commute sharing`,
    description: siteConfig.description,
    images: [
      {
        url: "/images/landing/hero-commute.jpg",
        width: 2400,
        height: 1600,
        alt: "Calm dawn road, CommuCircle commute",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name}, Safest daily commute sharing`,
    description: siteConfig.description,
    images: ["/images/landing/hero-commute.jpg"],
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <HomePage />;
}
