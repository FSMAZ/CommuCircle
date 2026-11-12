import {
  buildStepSequence as buildSharedStepSequence,
  normalizeOnboardingStep as normalizeSharedStep,
} from "./onboarding-steps";

export type Persona =
  | "employee"
  | "student"
  | "freelancer"
  | "business_owner"
  | "other";

export type OnboardingStepId =
  | "identity"
  | "location"
  | "preferences"
  | "confirm"
  | "contact"
  | "you"
  | "vehicle"
  | "schedule"
  | "route"
  | "welcome" // legacy aliases map into the 3-step flow
  | "avatar"
  | "full_name"
  | "phone"
  | "persona"
  | "driver_profile"
  | "rider_profile"
  | "commute"
  | "schedules"
  | "corridor"
  | "corridor_routes"
  | "home_area"
  | "work_area"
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

export type CaptainPricingMode = "fixed" | "flexible" | "custom";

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
  fuelType?: string;
  kmPerLiter?: number | null;
  perKmChargePkr?: number | null;
  ac?: boolean;
  vehicleIssues?: string | null;
  pricingMode?: CaptainPricingMode;
};

export type CaptainProfileExtras = {
  drivingLicenseNumber?: string | null;
  drivingLicensePhotoUrl?: string | null;
  experienceYears?: number | null;
  linkedInUrl?: string | null;
  instagramUrl?: string | null;
  twitterUrl?: string | null;
  bankAccountName?: string | null;
  bankName?: string | null;
  iban?: string | null;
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
  companyPreference?: "all_male" | "all_female" | "mix";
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
  weeklySchedule?: {
    version: 1;
    days: Array<{
      day: string;
      enabled: boolean;
      departureTime: string;
      returnTime: string | null;
    }>;
    completedAt?: string | null;
  };
  weeklyScheduleCompletedAt?: string | null;
  /** Weeks of the month this weekly rhythm applies (1–4). */
  monthWeeks?: number[];
  gender?: "male" | "female" | "other" | "prefer_not";
  companyAsDriver?: "all_male" | "all_female" | "mix";
  companyAsRider?: "all_male" | "all_female" | "mix";
  /** Office / company / university name */
  employerName?: string;
  /** Job title or role label */
  designation?: string;
  cityId?: string;
  cityName?: string;
  routeStops?: string[];
  selectedCorridors?: SelectedCorridor[];
  /** Up to 3 fixed recurring schedules */
  fixedSchedules?: FixedSchedule[];
  /** Saved scheduled + custom corridors (member dashboard). */
  memberRoutes?: MemberSavedRoute[];
};

export type MemberSavedRoute = {
  id: string;
  kind: "fixed" | "custom";
  name: string;
  from: string;
  to: string;
  home: { address: string; lat: number; lng: number };
  destination: { address: string; lat: number; lng: number };
  stops: Array<{ address: string; lat: number; lng: number }>;
  encodedPolyline?: string | null;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  savedAt: string;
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
  paymentPrefs?: {
    method?: "cash" | "easypaisa" | "jazzcash";
    easypaisa?: string;
    jazzcash?: string;
  } | null;
  homeArea: string | null;
  workArea: string | null;
  homeLat?: number | null;
  homeLng?: number | null;
  workLat?: number | null;
  workLng?: number | null;
  nic: string | null;
  notificationsEnabled: boolean | null;
};

export function normalizeOnboardingStep(
  step: string | null | undefined,
): OnboardingStepId {
  return normalizeSharedStep(step);
}

export function buildStepSequence(
  _hasVehicle: boolean | null,
  preLaunch = false,
): OnboardingStepId[] {
  return buildSharedStepSequence(preLaunch);
}
