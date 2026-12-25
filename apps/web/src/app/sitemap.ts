import type { MetadataRoute } from "next";

import { routes } from "@/constants/routes";
import { siteConfig } from "@/config/site";

/** [path, priority, change frequency] */
const pages: [string, number, "daily" | "weekly" | "monthly" | "yearly"][] = [
  [routes.home, 1, "daily"],
  [routes.findRide, 0.9, "weekly"],
  [routes.shareRide, 0.9, "weekly"],
  [routes.howItWorks, 0.9, "monthly"],
  [routes.walkingPartner, 0.8, "monthly"],
  [routes.hireDriver, 0.8, "monthly"],
  [routes.safety, 0.8, "monthly"],
  [routes.companies, 0.8, "monthly"],
  [routes.universities, 0.8, "monthly"],
  [routes.community, 0.7, "monthly"],
  [routes.about, 0.7, "monthly"],
  [routes.faq, 0.7, "monthly"],
  [routes.contact, 0.6, "yearly"],
  [routes.careers, 0.6, "weekly"],
  [routes.careerJob("junior-social-media-content-creator"), 0.4, "weekly"],
  [routes.signUp, 0.6, "yearly"],
  [routes.guidelines, 0.4, "yearly"],
  [routes.privacy, 0.3, "yearly"],
  [routes.terms, 0.3, "yearly"],
  [routes.deleteAccount, 0.3, "yearly"],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return pages.map(([path, priority, changeFrequency]) => ({
    url: path === "/" ? siteConfig.url : `${siteConfig.url}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));
}
