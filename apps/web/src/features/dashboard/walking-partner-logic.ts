import type { FixedSchedule } from "@/features/onboarding/types";
import { haversineKm } from "@/lib/commute-pricing";

export type WalkingWindow = "morning" | "evening";
export type MatchCategory = "perfect" | "strong" | "good" | "possible";
export type WalkPace = "relaxed" | "normal" | "brisk";

export type WalkingPartnerPrefs = {
  enabled: boolean;
  windows: WalkingWindow[];
  maxWalkMinutes: number;
  genderPref: "any" | "women";
  pace: WalkPace;
  note: string;
};

export type ScoreBreakdown = {
  corridor: number;
  schedule: number;
  walkDistance: number;
  timeWindow: number;
  trust: number;
  total: number;
};

export type WalkingPartnerCandidate = {
  id: string;
  name: string;
  corridor: string;
  area: string;
  lat: number;
  lng: number;
  walkMinutes: number;
  window: WalkingWindow;
  meetTime: string;
  pace: WalkPace;
  days: string[];
  score: number;
  category: MatchCategory;
  breakdown: ScoreBreakdown;
  reasons: string[];
  verified: boolean;
};

export const WALKING_PREFS_KEY = "cc_walking_partner_prefs_v1";
export const WALKING_SCHEDULE_KEY = "cc_walking_schedule_v1";

export type WalkDirection = "to_work" | "from_work";

export type WalkScheduleEntry = {
  id: string;
  direction: WalkDirection;
  meetPoint: string;
  time: string;
  days: string[];
  note: string;
};

export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const DEFAULT_WALK_SCHEDULE: WalkScheduleEntry = {
  id: "",
  direction: "to_work",
  meetPoint: "",
  time: "07:45",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  note: "",
};

const DEMO_PARTNERS: Omit<
  WalkingPartnerCandidate,
  "score" | "category" | "breakdown" | "reasons"
>[] = [
  {
    id: "wp-1",
    name: "Ayesha K.",
    corridor: "Malir Cantt → Saddar",
    area: "Malir Cantt Gate 2",
    lat: 24.936,
    lng: 67.192,
    walkMinutes: 6,
    window: "morning",
    meetTime: "07:40",
    pace: "normal",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    verified: true,
  },
  {
    id: "wp-2",
    name: "Hassan R.",
    corridor: "Gulshan → I.I. Chundrigar",
    area: "NIPA Chowrangi",
    lat: 24.9215,
    lng: 67.0872,
    walkMinutes: 8,
    window: "morning",
    meetTime: "07:50",
    pace: "brisk",
    days: ["Mon", "Wed", "Fri"],
    verified: true,
  },
  {
    id: "wp-3",
    name: "Sana M.",
    corridor: "North Nazimabad → Clifton",
    area: "Five Star Chowrangi",
    lat: 24.943,
    lng: 67.055,
    walkMinutes: 5,
    window: "evening",
    meetTime: "18:10",
    pace: "relaxed",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    verified: false,
  },
  {
    id: "wp-4",
    name: "Bilal A.",
    corridor: "Korangi → Landhi",
    area: "Quaidabad",
    lat: 24.843,
    lng: 67.2,
    walkMinutes: 7,
    window: "morning",
    meetTime: "07:35",
    pace: "normal",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    verified: true,
  },
  {
    id: "wp-5",
    name: "Fatima Z.",
    corridor: "Bahria → Saddar",
    area: "Super Highway Toll",
    lat: 24.99,
    lng: 67.12,
    walkMinutes: 10,
    window: "evening",
    meetTime: "18:00",
    pace: "normal",
    days: ["Sat", "Sun"],
    verified: true,
  },
  {
    id: "wp-6",
    name: "Omar J.",
    corridor: "Malir → Airport",
    area: "Drigh Road",
    lat: 24.902,
    lng: 67.145,
    walkMinutes: 4,
    window: "morning",
    meetTime: "07:45",
    pace: "brisk",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    verified: true,
  },
];

export const DEFAULT_WALKING_PREFS: WalkingPartnerPrefs = {
  enabled: true,
  windows: ["morning", "evening"],
  maxWalkMinutes: 8,
  genderPref: "any",
  pace: "normal",
  note: "",
};

export const MATCH_CATEGORY_LABELS: Record<
  MatchCategory,
  { label: string; color: string }
> = {
  perfect: { label: "Perfect match", color: "#0F5C4C" },
  strong: { label: "Strong match", color: "#2563eb" },
  good: { label: "Good match", color: "#64748b" },
  possible: { label: "Possible", color: "#94a3b8" },
};

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
}

function corridorOverlap(userFrom: string, userTo: string, partnerCorridor: string) {
  const u = normalize(`${userFrom} ${userTo}`);
  const p = normalize(partnerCorridor);
  const tokens = u.split(/\s+/).filter((t) => t.length > 3);
  let hits = 0;
  for (const t of tokens) {
    if (p.includes(t)) hits += 1;
  }
  return hits;
}

function scheduleOverlap(userDays: string[], partnerDays: string[]) {
  const set = new Set(userDays);
  return partnerDays.filter((d) => set.has(d)).length;
}

function paceMatch(user: WalkPace, partner: WalkPace) {
  if (user === partner) return 10;
  if (user === "normal" || partner === "normal") return 6;
  return 3;
}

function categoryFromScore(score: number): MatchCategory {
  if (score >= 85) return "perfect";
  if (score >= 70) return "strong";
  if (score >= 55) return "good";
  return "possible";
}

export function walkRadiusMeters(maxWalkMinutes: number) {
  return Math.round(maxWalkMinutes * 75);
}

export function computeMeetMidpoint(
  home: { lat: number; lng: number } | null,
  work: { lat: number; lng: number } | null,
  meetLabel?: string,
): { lat: number; lng: number; label: string } | null {
  if (!home || !work) return null;
  return {
    lat: (home.lat + work.lat) / 2,
    lng: (home.lng + work.lng) / 2,
    label: meetLabel ?? "Meet point",
  };
}

export function loadWalkSchedules(): WalkScheduleEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WALKING_SCHEDULE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WalkScheduleEntry[];
  } catch {
    return [];
  }
}

export function saveWalkSchedules(entries: WalkScheduleEntry[]) {
  try {
    window.localStorage.setItem(WALKING_SCHEDULE_KEY, JSON.stringify(entries));
  } catch {
    /* ignore */
  }
}

export function matchWalkingPartners(input: {
  homeArea: string | null;
  workArea: string | null;
  home?: { lat: number; lng: number } | null;
  work?: { lat: number; lng: number } | null;
  schedules: FixedSchedule[];
  walkSchedules?: WalkScheduleEntry[];
  prefs: WalkingPartnerPrefs;
}): WalkingPartnerCandidate[] {
  const from = input.homeArea ?? "Karachi";
  const to = input.workArea ?? "Work";
  const walkDays = (input.walkSchedules ?? []).flatMap((s) => s.days);
  const userDays = input.schedules.flatMap((s) => s.days);
  const uniqueDays = [
    ...new Set(
      walkDays.length
        ? walkDays
        : userDays.length
          ? userDays
          : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    ),
  ];

  const corridorMid =
    input.home && input.work
      ? {
          lat: (input.home.lat + input.work.lat) / 2,
          lng: (input.home.lng + input.work.lng) / 2,
        }
      : null;

  const scored = DEMO_PARTNERS.map((partner) => {
    const reasons: string[] = [];
    const breakdown: ScoreBreakdown = {
      corridor: 0,
      schedule: 0,
      walkDistance: 0,
      timeWindow: 0,
      trust: 0,
      total: 0,
    };

    const corridorHits = corridorOverlap(from, to, partner.corridor);
    if (corridorHits >= 2) {
      breakdown.corridor = 35;
      reasons.push("Same corridor");
    } else if (corridorHits === 1) {
      breakdown.corridor = 20;
      reasons.push("Nearby corridor");
    } else {
      breakdown.corridor = 6;
    }

    if (corridorMid) {
      const km = haversineKm(corridorMid, partner);
      if (km < 2) {
        breakdown.corridor += 8;
        reasons.push("Within 2 km of route");
      } else if (km < 5) {
        breakdown.corridor += 4;
      }
    }

    const dayOverlap = scheduleOverlap(uniqueDays, partner.days);
    if (dayOverlap >= 4) {
      breakdown.schedule = 28;
      reasons.push(`${dayOverlap} shared days`);
    } else if (dayOverlap >= 2) {
      breakdown.schedule = 18;
      reasons.push(`${dayOverlap} days overlap`);
    } else if (dayOverlap >= 1) {
      breakdown.schedule = 10;
      reasons.push("Some days overlap");
    }

    if (partner.walkMinutes <= input.prefs.maxWalkMinutes) {
      breakdown.walkDistance = 22;
      reasons.push(`${partner.walkMinutes} min walk`);
    } else if (partner.walkMinutes <= input.prefs.maxWalkMinutes + 3) {
      breakdown.walkDistance = 10;
      reasons.push("Slightly longer walk");
    } else {
      breakdown.walkDistance = 0;
    }

    if (input.prefs.windows.includes(partner.window)) {
      breakdown.timeWindow = 12;
      reasons.push(
        partner.window === "morning" ? "Morning window" : "Evening window",
      );
    }

    breakdown.timeWindow += paceMatch(input.prefs.pace, partner.pace);

    if (partner.verified) {
      breakdown.trust = 10;
      reasons.push("Verified");
    }

    breakdown.total = Math.min(
      99,
      breakdown.corridor +
        breakdown.schedule +
        breakdown.walkDistance +
        breakdown.timeWindow +
        breakdown.trust,
    );

    return {
      ...partner,
      score: breakdown.total,
      category: categoryFromScore(breakdown.total),
      breakdown,
      reasons: reasons.slice(0, 4),
    };
  });

  return scored
    .filter((p) => p.score >= 35)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}

export function loadWalkingPrefs(): WalkingPartnerPrefs {
  if (typeof window === "undefined") return DEFAULT_WALKING_PREFS;
  try {
    const raw = window.localStorage.getItem(WALKING_PREFS_KEY);
    if (!raw) return DEFAULT_WALKING_PREFS;
    return { ...DEFAULT_WALKING_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_WALKING_PREFS;
  }
}

export function saveWalkingPrefs(prefs: WalkingPartnerPrefs) {
  try {
    window.localStorage.setItem(WALKING_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}
