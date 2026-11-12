import type { DiscoveryMatch } from "@/features/discovery/types";
import type { CompanyPrefFilter } from "@/features/dashboard/captain-match-types";
import type { CaptainMatch } from "@/features/dashboard/captain-match-types";
import { mediaUrl } from "@/lib/media-url";

export type { CaptainMatch, CompanyPrefFilter } from "@/features/dashboard/captain-match-types";
export { COMPANY_PREF_LABELS } from "@/features/dashboard/captain-match-types";

/** Demo Captains on Korangi–Landhi / Shahrah-e-Faisal corridor (local preview). */
export const DEMO_CAPTAIN_MATCHES: import("@/features/dashboard/captain-match-types").CaptainMatch[] = [
  {
    id: "cap-ahmad",
    gender: "male",
    displayName: "Ahmad R.",
    avatarUrl: "/images/landing/cc-captain-drive.jpg",
    vehiclePhotoUrl: "/images/landing/Car_image.png",
    vehicleLabel: "Toyota Corolla · White · 2021",
    routeFrom: "Malir Cantt, Karachi",
    routeTo: "II Chundrigar Rd, Karachi",
    routePath: [
      { lat: 24.92, lng: 67.21 },
      { lat: 24.88, lng: 67.12 },
      { lat: 24.86, lng: 67.03 },
      { lat: 24.85, lng: 66.99 },
    ],
    scheduleDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    departureTime: "07:45",
    returnTime: "18:15",
    routeOverlapScore: 92,
    adminApproved: true,
    payment: {
      easypaisa: "0333 *** ** 42",
      jazzcash: "0300 *** ** 88",
      bankAccount: "PK** **** **** 4521",
      bankName: "HBL",
    },
    linkedinUrl: "https://linkedin.com/in/demo-captain-ahmad",
    instagramUrl: "https://instagram.com/demo_captain_ahmad",
  },
  {
    id: "cap-bilal",
    gender: "male",
    displayName: "Bilal K.",
    avatarUrl: "/images/landing/cc-morning-commute.jpg",
    vehiclePhotoUrl: "/images/landing/hero-vehicle.png",
    vehicleLabel: "Honda City · Silver · 2019",
    routeFrom: "Landhi, Karachi",
    routeTo: "Saddar, Karachi",
    routePath: [
      { lat: 24.84, lng: 67.2 },
      { lat: 24.86, lng: 67.08 },
      { lat: 24.86, lng: 67.01 },
    ],
    scheduleDays: ["Mon", "Wed", "Fri"],
    departureTime: "08:00",
    returnTime: "17:30",
    routeOverlapScore: 78,
    adminApproved: false,
    payment: {
      easypaisa: "0321 *** ** 19",
      jazzcash: "0312 *** ** 55",
    },
    linkedinUrl: "https://linkedin.com/in/demo-captain-bilal",
  },
  {
    id: "cap-sana",
    gender: "female",
    displayName: "Sana M.",
    avatarUrl: "/images/landing/cc-circler-ride.jpg",
    vehiclePhotoUrl: "/images/landing/Car_image.png",
    vehicleLabel: "Suzuki WagonR · Blue · 2020",
    routeFrom: "Korangi, Karachi",
    routeTo: "Clifton, Karachi",
    routePath: [
      { lat: 24.82, lng: 67.11 },
      { lat: 24.84, lng: 67.05 },
      { lat: 24.81, lng: 67.02 },
    ],
    scheduleDays: ["Mon", "Tue", "Thu", "Fri"],
    departureTime: "08:15",
    returnTime: "18:00",
    routeOverlapScore: 85,
    adminApproved: true,
    payment: {
      easypaisa: "0345 *** ** 71",
      bankAccount: "PK** **** **** 8834",
      bankName: "Meezan Bank",
    },
    linkedinUrl: "https://linkedin.com/in/demo-captain-sana",
    instagramUrl: "https://instagram.com/demo_captain_sana",
  },
  {
    id: "cap-fatima",
    gender: "female",
    displayName: "Fatima H.",
    avatarUrl: "/images/landing/cc-trust-community.jpg",
    vehiclePhotoUrl: "/images/landing/hero-car.png",
    vehicleLabel: "Toyota Vitz · Red · 2018",
    routeFrom: "Drigh Road, Karachi",
    routeTo: "I.I. Chundrigar, Karachi",
    routePath: [
      { lat: 24.89, lng: 67.14 },
      { lat: 24.87, lng: 67.06 },
      { lat: 24.85, lng: 67.0 },
    ],
    scheduleDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    departureTime: "07:30",
    returnTime: "18:30",
    routeOverlapScore: 88,
    adminApproved: false,
    payment: {
      jazzcash: "0301 *** ** 33",
    },
  },
  {
    id: "cap-usman",
    gender: "male",
    displayName: "Usman T.",
    avatarUrl: "/images/landing/cc-dawn-journey.jpg",
    vehiclePhotoUrl: "/images/landing/Car_image.png",
    vehicleLabel: "Kia Sportage · Black · 2022",
    routeFrom: "Malir, Karachi",
    routeTo: "DHA Phase 5, Karachi",
    routePath: [
      { lat: 24.91, lng: 67.18 },
      { lat: 24.87, lng: 67.1 },
      { lat: 24.8, lng: 67.05 },
    ],
    scheduleDays: ["Sat", "Sun"],
    departureTime: "09:00",
    routeOverlapScore: 45,
    adminApproved: true,
    payment: {
      easypaisa: "0331 *** ** 60",
      jazzcash: "0322 *** ** 14",
      bankAccount: "PK** **** **** 2290",
      bankName: "UBL",
    },
  },
];

export type RiderRouteContext = {
  fromLabel?: string | null;
  toLabel?: string | null;
};

function normRoute(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ");
}

/** Loose corridor overlap for demo — real API will use polyline match. */
export function captainMatchesRiderRoute(
  captain: import("@/features/dashboard/captain-match-types").CaptainMatch,
  rider: RiderRouteContext,
): boolean {
  if (!rider.fromLabel && !rider.toLabel) return captain.routeOverlapScore >= 70;
  const from = normRoute(rider.fromLabel ?? "");
  const to = normRoute(rider.toLabel ?? "");
  const capFrom = normRoute(captain.routeFrom);
  const capTo = normRoute(captain.routeTo);
  const tokens = [...from.split(" "), ...to.split(" ")].filter((t) => t.length > 3);
  const capText = `${capFrom} ${capTo}`;
  const hits = tokens.filter((t) => capText.includes(t)).length;
  return hits >= 1 || captain.routeOverlapScore >= 75;
}

export function filterCaptainsByGender(
  captains: import("@/features/dashboard/captain-match-types").CaptainMatch[],
  filter: CompanyPrefFilter,
): import("@/features/dashboard/captain-match-types").CaptainMatch[] {
  if (filter === "all_male") {
    return captains.filter((c) => c.gender === "male");
  }
  if (filter === "all_female") {
    return captains.filter((c) => c.gender === "female");
  }
  return captains;
}

/** Default filter from rider onboarding preference. */
export function defaultCompanyFilter(
  pref: CompanyPrefFilter | null | undefined,
): CompanyPrefFilter {
  if (pref === "all_male" || pref === "all_female" || pref === "mix") {
    return pref;
  }
  return "mix";
}

/** Which filter chips the rider may switch between. */
export function allowedCompanyFilters(
  riderPref: CompanyPrefFilter | null | undefined,
): CompanyPrefFilter[] {
  const p = defaultCompanyFilter(riderPref);
  if (p === "mix") return ["all_male", "all_female", "mix"];
  return [p];
}

function pickDemoFallback(
  filter: CompanyPrefFilter,
): import("@/features/dashboard/captain-match-types").CaptainMatch {
  const pool = filterCaptainsByGender(DEMO_CAPTAIN_MATCHES, filter);
  return pool[0] ?? DEMO_CAPTAIN_MATCHES[0]!;
}

/** Map live discovery API matches to dashboard captain cards. */
export function mapDiscoveryToCaptainMatches(
  items: DiscoveryMatch[],
): CaptainMatch[] {
  return items.map((m) => ({
    id: `${m.dailyRouteId}-${m.stopId ?? "direct"}`,
    gender: "male",
    displayName: m.driver.displayName,
    avatarUrl: mediaUrl(m.driver.avatarUrl) ?? "/images/landing/cc-captain-drive.jpg",
    vehiclePhotoUrl:
      mediaUrl(m.driver.photos?.[0]) ?? "/images/landing/Car_image.png",
    vehicleLabel: m.driver.vehicle,
    routeFrom: m.routePreview.from,
    routeTo: m.routePreview.to,
    routePath: [
      { lat: m.stopLat, lng: m.stopLng },
      ...(m.routePreview.destLat != null && m.routePreview.destLng != null
        ? [{ lat: m.routePreview.destLat, lng: m.routePreview.destLng }]
        : []),
    ],
    scheduleDays: m.scheduleDays,
    departureTime: "08:00",
    routeOverlapScore: Math.min(99, Math.round(m.score)),
    adminApproved: m.driver.reviewStatus === "approved",
    payment: {},
  }));
}

export function matchCaptainsForRider(input: {
  riderPref: CompanyPrefFilter | null | undefined;
  activeFilter: CompanyPrefFilter;
  riderRoute: RiderRouteContext;
  /** Local preview — always show at least one sample card. */
  ensureDemoPreview?: boolean;
}): import("@/features/dashboard/captain-match-types").CaptainMatch[] {
  const onRoute = DEMO_CAPTAIN_MATCHES.filter((c) =>
    captainMatchesRiderRoute(c, input.riderRoute),
  );
  let byGender = filterCaptainsByGender(onRoute, input.activeFilter);
  byGender = byGender.sort((a, b) => b.routeOverlapScore - a.routeOverlapScore);

  if (byGender.length === 0 && input.ensureDemoPreview !== false) {
    return [pickDemoFallback(input.activeFilter)];
  }
  return byGender;
}
