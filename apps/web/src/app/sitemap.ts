import type { MetadataRoute } from "next";

import { routes } from "@/constants/routes";
import { siteConfig } from "@/config/site";

const paths = [
  routes.home,
  routes.about,
  routes.safety,
  routes.companies,
  routes.universities,
  routes.faq,
  routes.contact,
  routes.privacy,
  routes.terms,
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return paths.map((path) => ({
    url: path === "/" ? siteConfig.url : `${siteConfig.url}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
}
