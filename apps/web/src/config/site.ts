import {
  APP_DESCRIPTION,
  APP_NAME,
  APP_SUBTAGLINE,
  APP_TAGLINE,
} from "@/constants/app";

export const siteConfig = {
  name: APP_NAME,
  tagline: APP_TAGLINE,
  subtagline: APP_SUBTAGLINE,
  description: `${APP_DESCRIPTION} CommuCircle connects people in Pakistan who share similar routes and schedules for calmer, more human daily commutes.`,
  locale: "en",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://commucircle.com",
  keywords: [
    "commute sharing Pakistan",
    "daily seat sharing",
    "trusted carpool",
    "shared commute",
    "Captain Circler",
    "workplace commute",
    "university rideshare",
  ],
  social: {
    linkedin: "https://www.linkedin.com/company/commucircle/",
    instagram: "https://www.instagram.com/commucircle/",
    x: "https://x.com/CommuCircle",
  },
} as const;
