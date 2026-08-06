import { APP_NAME, APP_TAGLINE } from "@/constants/app";

export const siteConfig = {
  name: APP_NAME,
  tagline: APP_TAGLINE,
  description:
    "CommuCircle is the safest way to share your daily commute, with verified people from your company or university, on routes you already take.",
  locale: "en",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://commucircle.com",
  keywords: [
    "commute sharing",
    "trusted carpool",
    "company commute",
    "university rideshare",
    "daily commute",
    "safe ride sharing",
  ],
} as const;
