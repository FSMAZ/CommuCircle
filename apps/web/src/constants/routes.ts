/**
 * Named application routes.
 */
export const routes = {
  home: "/",
  about: "/about",
  safety: "/safety",
  companies: "/companies",
  universities: "/universities",
  faq: "/faq",
  contact: "/contact",
  careers: "/careers",
  careerJob: (slug: string) => `/careers/${slug}` as const,
  careerApply: (slug: string) => `/careers/${slug}/apply` as const,
  privacy: "/privacy",
  terms: "/terms",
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

/** Primary public-site navigation (homepage + marketing shell). */
export const homeNav = [
  { href: "/#how-it-works", label: "How it works" },
  { href: routes.safety, label: "Safety" },
  { href: "/#communities", label: "For Communities" },
  { href: routes.faq, label: "FAQ" },
] as const;

export const footerNav = [
  { href: routes.about, label: "About" },
  { href: routes.safety, label: "Safety" },
  { href: routes.companies, label: "Companies" },
  { href: routes.universities, label: "Universities" },
  { href: routes.careers, label: "Careers" },
  { href: routes.faq, label: "FAQ" },
  { href: routes.contact, label: "Contact" },
  { href: routes.privacy, label: "Privacy" },
  { href: routes.terms, label: "Terms" },
] as const;
