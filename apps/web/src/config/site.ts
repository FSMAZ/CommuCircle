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
  description: `${APP_DESCRIPTION} Share trusted daily seats across Karachi and Pakistan — workplace and campus circles with verified Captains, calmer mornings, and human routes.`,
  locale: "en",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://commucircle.com",
  keywords: [
    "commute sharing Pakistan",
    "Karachi carpool",
    "daily seat sharing",
    "trusted carpool",
    "shared commute Karachi",
    "Captain Circler",
    "workplace commute",
    "university rideshare Pakistan",
    "office carpool app",
  ],
  social: {
    linkedin: "https://www.linkedin.com/company/commucircle/",
    instagram: "https://www.instagram.com/commucircle/",
    x: "https://x.com/CommuCircle",
  },
} as const;
