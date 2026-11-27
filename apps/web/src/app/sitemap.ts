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
  routes.careers,
  routes.careerJob("junior-social-media-content-creator"),
  routes.privacy,
  routes.terms,
  routes.signIn,
  routes.signUp,
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return paths.map((path) => ({
    url: path === "/" ? siteConfig.url : `${siteConfig.url}${path}`,
    lastModified: now,
    changeFrequency: path === "/" ? ("daily" as const) : ("weekly" as const),
    priority: path === "/" ? 1 : path === routes.signUp || path === routes.signIn ? 0.8 : 0.7,
  }));
}
