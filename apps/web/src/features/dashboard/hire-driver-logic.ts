import type { FixedSchedule } from "@/features/onboarding/types";

export type HireDriverCompensation = "monthly" | "per_trip" | "hybrid";
export type TransmissionPref = "manual" | "automatic" | "any";

export type HireDriverRequest = {
  enabled: boolean;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  registrationNumber: string;
  transmission: TransmissionPref;
  seats: number;
  routeFrom: string;
  routeTo: string;
  shiftStart: string;
  shiftEnd: string;
  days: string[];
  compensation: HireDriverCompensation;
  budgetMin: number;
  budgetMax: number;
  fuelIncluded: boolean;
  minExperienceYears: number;
  licenseClass: "LTV" | "HTV" | "any";
  backgroundCheck: boolean;
  languages: string[];
  note: string;
};

export type DriverCandidate = {
  id: string;
  name: string;
  experienceYears: number;
  rating: number;
  tripsCompleted: number;
  licenseClass: string;
  transmission: TransmissionPref;
  corridors: string[];
  availability: string[];
  expectedSalary: number;
  verified: boolean;
  score: number;
  category: "ideal" | "strong" | "available";
  reasons: string[];
  breakdown: {
    corridor: number;
    schedule: number;
    experience: number;
    budget: number;
    trust: number;
  };
};

export const HIRE_DRIVER_KEY = "cc_hire_driver_request_v1";
export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const DEFAULT_HIRE_DRIVER_REQUEST: HireDriverRequest = {
  enabled: false,
  vehicleMake: "",
  vehicleModel: "",
  vehicleYear: "",
  registrationNumber: "",
  transmission: "any",
  seats: 4,
  routeFrom: "",
  routeTo: "",
  shiftStart: "08:00",
  shiftEnd: "18:00",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  compensation: "monthly",
  budgetMin: 35000,
  budgetMax: 55000,
  fuelIncluded: true,
  minExperienceYears: 3,
  licenseClass: "LTV",
  backgroundCheck: true,
  languages: ["Urdu", "English"],
  note: "",
};

const DEMO_DRIVERS: Omit<
  DriverCandidate,
  "score" | "category" | "reasons" | "breakdown"
>[] = [
  {
    id: "hd-1",
    name: "Imran S.",
    experienceYears: 8,
    rating: 4.9,
    tripsCompleted: 1240,
    licenseClass: "LTV",
    transmission: "manual",
    corridors: ["Malir → Saddar", "Airport corridor"],
    availability: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    expectedSalary: 48000,
    verified: true,
  },
  {
    id: "hd-2",
    name: "Kamran A.",
    experienceYears: 5,
    rating: 4.7,
    tripsCompleted: 680,
    licenseClass: "LTV",
    transmission: "automatic",
    corridors: ["Gulshan → I.I. Chundrigar", "Clifton"],
    availability: ["Mon", "Wed", "Fri"],
    expectedSalary: 42000,
    verified: true,
  },
  {
    id: "hd-3",
    name: "Rashid M.",
    experienceYears: 12,
    rating: 4.95,
    tripsCompleted: 2100,
    licenseClass: "HTV",
    transmission: "manual",
    corridors: ["Korangi → Landhi", "Port Qasim"],
    availability: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    expectedSalary: 52000,
    verified: true,
  },
  {
    id: "hd-4",
    name: "Usman H.",
    experienceYears: 3,
    rating: 4.5,
    tripsCompleted: 290,
    licenseClass: "LTV",
    transmission: "automatic",
    corridors: ["North Nazimabad → Clifton"],
    availability: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    expectedSalary: 38000,
    verified: false,
  },
  {
    id: "hd-5",
    name: "Farhan K.",
    experienceYears: 6,
    rating: 4.8,
    tripsCompleted: 910,
    licenseClass: "LTV",
    transmission: "manual",
    corridors: ["Bahria → Saddar", "Super Highway"],
    availability: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    expectedSalary: 45000,
    verified: true,
  },
];

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
}

function corridorScore(from: string, to: string, corridors: string[]) {
  const route = normalize(`${from} ${to}`);
  const tokens = route.split(/\s+/).filter((t) => t.length > 3);
  let best = 0;
  for (const c of corridors) {
    const p = normalize(c);
    let hits = 0;
    for (const t of tokens) {
      if (p.includes(t)) hits += 1;
    }
    best = Math.max(best, hits);
  }
  if (best >= 2) return 35;
  if (best === 1) return 20;
  return 8;
}

function scheduleScore(reqDays: string[], avail: string[]) {
  const set = new Set(reqDays);
  const overlap = avail.filter((d) => set.has(d)).length;
  if (overlap >= 5) return 25;
  if (overlap >= 3) return 18;
  if (overlap >= 1) return 10;
  return 0;
}

function categoryFromScore(score: number): DriverCandidate["category"] {
  if (score >= 82) return "ideal";
  if (score >= 65) return "strong";
  return "available";
}

export function loadHireDriverRequest(): HireDriverRequest {
  if (typeof window === "undefined") return DEFAULT_HIRE_DRIVER_REQUEST;
  try {
    const raw = window.localStorage.getItem(HIRE_DRIVER_KEY);
    if (!raw) return DEFAULT_HIRE_DRIVER_REQUEST;
    return { ...DEFAULT_HIRE_DRIVER_REQUEST, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HIRE_DRIVER_REQUEST;
  }
}

export function saveHireDriverRequest(req: HireDriverRequest) {
  try {
    window.localStorage.setItem(HIRE_DRIVER_KEY, JSON.stringify(req));
  } catch {
    /* ignore */
  }
}

export function matchDriversForHire(input: {
  request: HireDriverRequest;
  homeArea: string | null;
  workArea: string | null;
  schedules: FixedSchedule[];
}): DriverCandidate[] {
  const from = input.request.routeFrom || input.homeArea || "Karachi";
  const to = input.request.routeTo || input.workArea || "Work";
  const days =
    input.request.days.length > 0
      ? input.request.days
      : input.schedules.flatMap((s) => s.days).length
        ? [...new Set(input.schedules.flatMap((s) => s.days))]
        : ["Mon", "Tue", "Wed", "Thu", "Fri"];

  const scored = DEMO_DRIVERS.map((driver) => {
    const reasons: string[] = [];
    const breakdown = {
      corridor: corridorScore(from, to, driver.corridors),
      schedule: scheduleScore(days, driver.availability),
      experience: 0,
      budget: 0,
      trust: 0,
    };

    if (driver.experienceYears >= input.request.minExperienceYears) {
      breakdown.experience = Math.min(20, 8 + driver.experienceYears);
      reasons.push(`${driver.experienceYears} yrs experience`);
    } else {
      breakdown.experience = Math.max(0, driver.experienceYears * 2);
    }

    if (
      input.request.transmission === "any" ||
      driver.transmission === input.request.transmission
    ) {
      breakdown.experience += 4;
      reasons.push(
        driver.transmission === "automatic" ? "Auto specialist" : "Manual driver",
      );
    }

    if (
      input.request.licenseClass === "any" ||
      driver.licenseClass === input.request.licenseClass
    ) {
      breakdown.trust += 8;
      reasons.push(`${driver.licenseClass} license`);
    }

    if (driver.expectedSalary <= input.request.budgetMax) {
      breakdown.budget = 15;
      reasons.push("Within budget");
    } else if (driver.expectedSalary <= input.request.budgetMax * 1.1) {
      breakdown.budget = 8;
      reasons.push("Near budget");
    }

    if (driver.verified) {
      breakdown.trust += 10;
      reasons.push("Verified");
    }

    if (input.request.backgroundCheck && driver.verified) {
      breakdown.trust += 5;
    }

    const score = Math.min(
      99,
      breakdown.corridor +
        breakdown.schedule +
        breakdown.experience +
        breakdown.budget +
        breakdown.trust,
    );

    return {
      ...driver,
      score,
      category: categoryFromScore(score),
      reasons: reasons.slice(0, 4),
      breakdown,
    };
  });

  return scored
    .filter((d) => d.score >= 40)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}

export const HIRE_DRIVER_REQUIREMENTS = [
  {
    id: "vehicle",
    title: "Vehicle ownership",
    items: [
      "Registration book (original or attested copy)",
      "Valid token tax & insurance",
      "Vehicle photos (front, back, interior)",
    ],
  },
  {
    id: "route",
    title: "Route & schedule",
    items: [
      "Fixed pickup & drop locations",
      "Shift start/end times",
      "Working days (Mon–Fri typical)",
    ],
  },
  {
    id: "driver",
    title: "Driver requirements",
    items: [
      "Valid LTV/HTV license (5+ years)",
      "Police verification / background check",
      "Clean driving record",
      "References from previous employer",
    ],
  },
  {
    id: "pay",
    title: "Compensation",
    items: [
      "Monthly salary or per-trip rate",
      "Fuel policy (owner vs driver)",
      "Overtime & holiday terms",
    ],
  },
] as const;
