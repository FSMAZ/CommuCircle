export type AdminMemberRole = "driver" | "rider" | "unset";

export type AdminAccountStatusCode =
  "email_pending" | "onboarding" | "schedule_pending" | "ready";

export type AdminRegistrationUser = {
  accountId: string;
  displayName: string;
  email: string;
  phoneE164: string | null;
  role: AdminMemberRole;
  roleLabel: "Captain" | "Circler" | "Unset";
  accountStatus: {
    code: AdminAccountStatusCode;
    label: string;
    onboardingState: string;
    nextStep: string;
  };
  onboardingCompleted: boolean;
  weeklyScheduleCompleted: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  consentsAccepted: boolean;
  reviewStatus: string;
  registeredAt: string;
  homeArea: string | null;
  workArea: string | null;
  persona: string | null;
  gender: string | null;
  companyAsCaptain: string | null;
  companyAsCircler: string | null;
  weeklyDays: string[];
  weeklySchedule: Array<{
    day: string;
    enabled: boolean;
    departureTime: string;
    returnTime: string | null;
  }>;
  leaveAfter: string | null;
  leaveBefore: string | null;
  corridorStops: string[];
  paymentPrefs: {
    cash?: boolean;
    easypaisa?: string | null;
    jazzcash?: string | null;
  } | null;
  vehicles?: Array<{
    label: string;
    registrationNumber: string | null;
    photoCount: number;
    vehicleType: string | null;
  }>;
  routes: {
    count: number;
    primary: {
      commuteRouteId: string;
      ownerRole: "DRIVER" | "RIDER";
      from: string;
      to: string;
      label: string | null;
    } | null;
  };
};

export type AdminRegistrationsResponse = {
  items: AdminRegistrationUser[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type AdminStatsResponse = {
  users: number;
  drivers: number;
  riders: number;
  pendingDrivers: number;
  activeRoutes: number;
  driverRoutes: number;
  riderRoutes: number;
  openRequests: number;
  communityAreas: number;
  onboardingComplete?: number;
  captains?: number;
  circlers?: number;
  pendingCaptains?: number;
};

export type AdminRoleFilter = "all" | "driver" | "rider";
