import type { Metadata } from "next";

import { siteConfig } from "@/config/site";

const DEFAULT_OG = "/images/landing/og-social.jpg";

export function pageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const url = path === "/" ? siteConfig.url : `${siteConfig.url}${path}`;
  const fullTitle = `${title} · ${siteConfig.name}`;
  const ogDims =
    image === DEFAULT_OG
      ? { width: 1200, height: 630 }
      : { width: 1200, height: 630 };

  return {
    title,
    description,
    keywords: [...siteConfig.keywords],
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      url,
      siteName: siteConfig.name,
      title: fullTitle,
      description,
      images: [{ url: image, ...ogDims, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

/** BreadcrumbList structured data for a page one level below home. */
export function breadcrumbLd(name: string, path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.url },
      {
        "@type": "ListItem",
        position: 2,
        name,
        item: `${siteConfig.url}${path}`,
      },
    ],
  };
}

/** FAQPage structured data from plain question/answer pairs. */
export function faqLd(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    })),
  };
}
