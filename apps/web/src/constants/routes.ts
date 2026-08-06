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
  privacy: "/privacy",
  terms: "/terms",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  onboardingVerifyEmail: "/onboarding/verify-email",
  onboardingConsents: "/onboarding/consents",
  onboardingSetup: "/onboarding",
  onboardingDriver: "/onboarding/share-car",
  onboardingRider: "/onboarding/find-seat",
  onboardingReady: "/onboarding/ready",
  suggestedRides: "/rides",
  rideRequests: "/rides/requests",
  rideRequest: (id: string) => `/rides/requests/${id}` as const,
  dailyRoutes: "/routes",
  dailyRouteNew: "/routes/new",
  dailyRouteEdit: (id: string) => `/routes/${id}` as const,
  driverDashboard: "/dashboard",
  riderDashboard: "/join",
  riderProfile: "/join/profile",
  /** Post-onboarding details (vehicles, NIC, verify, earnings). */
  detailsSetup: "/setup",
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
