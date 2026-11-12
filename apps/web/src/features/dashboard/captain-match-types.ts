export type CaptainGender = "male" | "female";

export type CompanyPrefFilter = "all_male" | "all_female" | "mix";

export const COMPANY_PREF_LABELS: Record<CompanyPrefFilter, string> = {
  all_male: "All male",
  all_female: "All female",
  mix: "Mix",
};

export type CaptainPaymentInfo = {
  easypaisa?: string;
  jazzcash?: string;
  bankAccount?: string;
  bankName?: string;
};

export type CaptainMatch = {
  id: string;
  gender: CaptainGender;
  displayName: string;
  avatarUrl: string;
  vehiclePhotoUrl: string;
  vehicleLabel: string;
  routeFrom: string;
  routeTo: string;
  routePath: Array<{ lat: number; lng: number }>;
  scheduleDays: string[];
  departureTime: string;
  returnTime?: string;
  routeOverlapScore: number;
  /** Admin verified payment + identity (Rs 1 test transfer). */
  adminApproved: boolean;
  payment: CaptainPaymentInfo;
  linkedinUrl?: string;
  instagramUrl?: string;
};

export type InterestState =
  | "none"
  | "sent"
  | "accepted"
  | "declined";
