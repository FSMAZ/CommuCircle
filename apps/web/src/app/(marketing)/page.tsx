import type { Metadata } from "next";

import { APP_DESCRIPTION, APP_TAGLINE } from "@/constants/app";
import { HomePage } from "@/features/marketing/home-page";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: {
    absolute: `CommuCircle | ${APP_TAGLINE}`,
  },
  description: `${APP_DESCRIPTION} ${siteConfig.description}`,
  keywords: [...siteConfig.keywords],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `CommuCircle | ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
    images: [
      {
        url: "/images/landing/cc-map-hero.jpg",
        width: 2400,
        height: 1600,
        alt: "CommuCircle, move together across Pakistan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `CommuCircle | ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
    images: ["/images/landing/cc-map-hero.jpg"],
  },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <HomePage />;
}
