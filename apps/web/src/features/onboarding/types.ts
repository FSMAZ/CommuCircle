export type Persona =
  | "employee"
  | "student"
  | "freelancer"
  | "business_owner"
  | "other";

export type OnboardingStepId =
  | "welcome"
  | "avatar"
  | "full_name"
  | "phone"
  | "persona"
  | "vehicle"
  | "driver_profile"
  | "rider_profile"
  | "commute"
  | "schedules"
  | "corridor" // legacy
  | "corridor_routes" // legacy
  | "home_area" // legacy
  | "work_area" // legacy
  | "notifications"
  | "finish";

export type ScheduleCategory =
  | "work"
  | "university"
  | "errand"
  | "family"
  | "custom";

export type FixedSchedule = {
  id: string;
  category: ScheduleCategory;
  label: string;
  from: string;
  to: string;
  days: string[];
  leaveAfter: string;
  leaveBefore: string;
};

export type DriverVehicle = {
  id: string;
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  registrationNumber?: string | null;
  seatsAvailable?: number;
  year?: number | null;
  photos?: string[];
};

export type DriverData = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  registrationNumber?: string | null;
  seatsAvailable?: number;
  seats?: number;
  note?: string;
  nic?: string | null;
  /** Multiple vehicles (post-onboarding details setup). */
  vehicles?: DriverVehicle[];
  defaultRoute?: { from?: string; to?: string } | null;
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

export type RiderData = {
  maxWalkMinutes?: number;
  preferQuiet?: boolean;
  commuteRoute?: { from?: string; to?: string } | null;
  pickupArea?: string;
  dropoffArea?: string;
  travelTime?: { departAfter?: string; departBefore?: string } | null;
  preferences?: {
    preferQuiet?: boolean;
    womenPreferred?: boolean;
    flexiblePickup?: boolean;
    maxWalkMinutes?: number;
  } | null;
};

export type SelectedCorridor = {
  id: string;
  label: string;
  via: string[];
  path?: string[];
};

export type CommutePrefs = {
  days?: string[];
  leaveAfter?: string;
  leaveBefore?: string;
  cityId?: string;
  cityName?: string;
  routeStops?: string[];
  selectedCorridors?: SelectedCorridor[];
  /** Up to 3 fixed recurring schedules */
  fixedSchedules?: FixedSchedule[];
};

export type OnboardingDraft = {
  step: OnboardingStepId;
  completed: boolean;
  avatarUrl: string | null;
  fullName: string;
  phoneE164: string | null;
  phoneVerified: boolean;
  persona: Persona | null;
  hasVehicle: boolean | null;
  driverData: DriverData | null;
  riderData: RiderData | null;
  commutePrefs: CommutePrefs | null;
  homeArea: string | null;
  workArea: string | null;
  notificationsEnabled: boolean | null;
};

export function normalizeOnboardingStep(
  step: string | null | undefined,
): OnboardingStepId {
  // Legacy heavy steps → drop into the short flow.
  if (
    step === "home_area" ||
    step === "work_area" ||
    step === "corridor" ||
    step === "corridor_routes" ||
    step === "schedules" ||
    step === "commute" ||
    step === "notifications" ||
    step === "avatar" ||
    step === "driver_profile" ||
    step === "rider_profile"
  ) {
    return "persona";
  }
  return (step as OnboardingStepId) || "welcome";
}

/** Short signup + schedule so matching can show day overlap. */
export function buildStepSequence(_hasVehicle: boolean | null): OnboardingStepId[] {
  return [
    "welcome",
    "full_name",
    "phone",
    "persona",
    "vehicle",
    "commute",
    "schedules",
    "finish",
  ];
}
