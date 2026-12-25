/**
 * Named application routes.
 */
export const routes = {
  home: "/",
  about: "/about",
  /* Redesign pages from the mockup. Until each page exists, nav links use the
     homepage anchor in `sitePages` below; switch the href when the page ships. */
  howItWorks: "/how-it-works",
  findRide: "/find-a-ride",
  shareRide: "/share-a-ride",
  walkingPartner: "/walking-partner",
  hireDriver: "/hire-a-driver",
  community: "/community",
  safety: "/safety",
  companies: "/companies",
  universities: "/universities",
  faq: "/faq",
  contact: "/contact",
  careers: "/careers",
  careerJob: (slug: string) => `/careers/${slug}` as const,
  careerApply: (slug: string) => `/careers/${slug}/apply` as const,
  privacy: "/privacy",
  deleteAccount: "/delete-account",
  terms: "/terms",
  guidelines: "/community-guidelines",
  signIn: "/sign-in",
  signUp: "/sign-up",
  /** Sign-in with safe return path (e.g. careers apply). */
  signInWithNext: (path: string) =>
    `/sign-in?next=${encodeURIComponent(path)}` as const,
  signUpWithNext: (path: string) =>
    `/sign-up?next=${encodeURIComponent(path)}` as const,
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  onboardingVerifyEmail: "/onboarding/verify-email",
  onboardingConsents: "/onboarding/consents",
  onboardingSetup: "/onboarding",
  onboardingDriver: "/onboarding/share-car",
  onboardingRider: "/onboarding/find-seat",
  onboardingReady: "/onboarding/ready",
  weeklySchedule: "/onboarding/weekly-schedule",
  scheduleEdit: "/schedule",
  suggestedRides: "/rides",
  rideRequests: "/rides/requests",
  rideRequest: (id: string) => `/rides/requests/${id}` as const,
  /** Pre-launch welcome + live countdown (after onboarding). */
  preLaunchWelcome: "/pre-launch",
  dailyRoutes: "/routes",
  dailyRouteNew: "/routes/new",
  dailyRouteEdit: (id: string) => `/routes/${id}` as const,
  driverDashboard: "/dashboard",
  riderDashboard: "/join",
  riderProfile: "/join/profile",
  /** Post-onboarding details (vehicles, NIC, verify, earnings). */
  detailsSetup: "/setup",
  /** Progressive Captain registration — does not activate Captain until complete. */
  captainSetup: "/captain-setup",
  /** Admin pre-launch registration management. */
  /** In-app admin (registrations, stats) — sign in on web first. */
  adminPanel: "/admin",
} as const;

export type AppRoute = (typeof routes)[keyof typeof routes];

export const marketingNav = [
  { href: routes.about, label: "About" },
  { href: routes.safety, label: "Safety" },
  { href: routes.companies, label: "Companies" },
  { href: routes.universities, label: "Universities" },
  { href: routes.faq, label: "FAQ" },
  { href: routes.contact, label: "Contact" },
] as const;

/** Every public page, with the short note shown in the menus. */
export const sitePages = {
  findRide: {
    href: routes.findRide,
    label: "Find a ride",
    note: "See who already drives past you",
  },
  shareRide: {
    href: routes.shareRide,
    label: "Share a ride",
    note: "Fill the empty seats, split the petrol",
  },
  walkingPartner: {
    href: routes.walkingPartner,
    label: "Walking partner",
    note: "Coming soon",
  },
  hireDriver: {
    href: routes.hireDriver,
    label: "Hire a driver",
    note: "Coming soon",
  },
  howItWorks: {
    href: routes.howItWorks,
    label: "How it works",
    note: "From your route to the first ride",
  },
  community: {
    href: routes.community,
    label: "Community",
    note: "Offices, campuses and neighbourhoods",
  },
  about: {
    href: routes.about,
    label: "About",
    note: "Who we are and why we started",
  },
  safety: {
    href: routes.safety,
    label: "Safety & trust",
    note: "How we check people and handle reports",
  },
  faq: {
    href: routes.faq,
    label: "FAQ",
    note: "Straight answers to the usual questions",
  },
  careers: {
    href: routes.careers,
    label: "Careers",
    note: "Help us fix the daily commute",
  },
  contact: {
    href: routes.contact,
    label: "Contact us",
    note: "Reach someone on the team",
  },
  companies: { href: routes.companies, label: "For companies" },
  universities: { href: routes.universities, label: "For universities" },
  privacy: { href: routes.privacy, label: "Privacy" },
  terms: { href: routes.terms, label: "Terms" },
  deleteAccount: { href: routes.deleteAccount, label: "Delete account" },
  guidelines: { href: routes.guidelines, label: "Community guidelines" },
} as const;

/** Header: main links, plus the rest under "More". */
export const homeNav = [
  sitePages.findRide,
  sitePages.shareRide,
  sitePages.community,
  sitePages.about,
] as const;

export const moreNav = [
  {
    title: "Getting around",
    links: [
      sitePages.howItWorks,
      sitePages.walkingPartner,
      sitePages.hireDriver,
    ],
  },
  {
    title: "Company",
    links: [
      sitePages.safety,
      sitePages.faq,
      sitePages.careers,
      sitePages.contact,
    ],
  },
] as const;

/** Footer columns. */
export const footerColumns = [
  {
    title: "Get moving",
    links: [
      sitePages.findRide,
      sitePages.shareRide,
      sitePages.walkingPartner,
      sitePages.hireDriver,
      sitePages.howItWorks,
    ],
  },
  {
    title: "CommuCircle",
    links: [
      sitePages.about,
      sitePages.community,
      sitePages.careers,
      sitePages.contact,
    ],
  },
  {
    title: "Trust",
    links: [
      sitePages.safety,
      sitePages.faq,
      sitePages.guidelines,
      sitePages.privacy,
      sitePages.terms,
      sitePages.deleteAccount,
    ],
  },
  {
    title: "For teams",
    links: [sitePages.companies, sitePages.universities],
  },
] as const;

/** Dashboard tabs the public site can send people straight into. */
export type AppTab =
  "home" | "find" | "driver" | "walking" | "need-driver" | "my-routes";

/**
 * Link into a member dashboard tab. Signed-in members land on it directly;
 * everyone else is sent to sign in (or sign up) and brought back afterwards.
 */
export function appTab(tab: AppTab): string {
  return `${routes.riderDashboard}?tab=${tab}`;
}
