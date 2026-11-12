import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Monda } from "next/font/google";
import Script from "next/script";

import { APP_NAME } from "@/constants/app";
import { siteConfig } from "@/config/site";
import { AppProviders } from "@/providers/app-providers";

import "./globals.css";

const monda = Monda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-monda",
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
    default: APP_NAME,
    template: `%s · ${APP_NAME}`,
  },
  description: siteConfig.description,
  applicationName: APP_NAME,
  verification: {
    google: "google2a991efd49371a26",
  },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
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
      className={`${monda.variable} ${ibmPlexMono.variable} h-full`}
    >
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-9R3WEK720N"
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-9R3WEK720N');
        `}
      </Script>
      <body className="flex min-h-full flex-col font-sans antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
