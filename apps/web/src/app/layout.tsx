import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { CookieBanner } from "@/components/consent/cookie-banner";
import { APP_NAME } from "@/constants/app";
import { siteConfig } from "@/config/site";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F5C4C",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${APP_NAME} | Move together across Pakistan`,
    template: `%s · ${APP_NAME}`,
  },
  description: siteConfig.description,
  applicationName: APP_NAME,
  keywords: [...siteConfig.keywords],
  authors: [{ name: APP_NAME }],
  creator: APP_NAME,
  verification: {
    google: "google2a991efd49371a26",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${APP_NAME} | Move together.`,
    description: siteConfig.description,
    images: [
      {
        url: "/images/landing/og-social.jpg",
        width: 1200,
        height: 630,
        alt: "CommuCircle — Move together across Pakistan",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} | Move together.`,
    description: siteConfig.description,
    images: ["/images/landing/og-social.jpg"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.png", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${jakarta.variable} ${ibmPlexMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col font-sans antialiased">
        <AppProviders>
          {children}
          <CookieBanner />
        </AppProviders>
      </body>
    </html>
  );
}
