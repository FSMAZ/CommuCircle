import type {
  CommutePrefs,
  DriverData,
  OnboardingDraft,
  Persona,
  RiderData,
} from "./types";

export type IdentityFormState = {
  fullName: string;
  phoneE164: string;
  persona: Persona;
  nic: string;
  employerName: string;
  designation: string;
  avatarUrl: string | null;
};

export type CaptainVehicleFormState = {
  brand: string;
  model: string;
  color: string;
  registrationNumber: string;
  seatsAvailable: number;
};

/** Never send hasVehicle:false — backend Phase 1 blocks Captain downgrade. */
export function shouldIncludeHasVehicle(
  hasVehicle: boolean | null | undefined,
): hasVehicle is true {
  return hasVehicle === true;
}

export function buildCommutePrefsPatch(
  existing: CommutePrefs | null | undefined,
  input: {
    routeStops: string[];
    weeklySchedule: CommutePrefs["weeklySchedule"];
    monthWeeks: number[];
    gender?: CommutePrefs["gender"];
    companyAsDriver?: CommutePrefs["companyAsDriver"];
    companyAsRider?: CommutePrefs["companyAsRider"];
    employerName?: string;
    designation?: string;
    cityId?: string;
    cityName?: string;
  },
): CommutePrefs {
  return {
    ...(existing ?? {}),
    routeStops: input.routeStops.map((s) => s.trim()).filter(Boolean),
    weeklySchedule: input.weeklySchedule,
    monthWeeks: input.monthWeeks,
    ...(input.gender ? { gender: input.gender } : {}),
    ...(input.companyAsDriver ? { companyAsDriver: input.companyAsDriver } : {}),
    ...(input.companyAsRider ? { companyAsRider: input.companyAsRider } : {}),
    ...(input.employerName?.trim()
      ? { employerName: input.employerName.trim() }
      : {}),
    ...(input.designation?.trim()
      ? { designation: input.designation.trim() }
      : {}),
    ...(input.cityId?.trim()
      ? { cityId: input.cityId.trim().toLowerCase() }
      : {}),
    ...(input.cityName?.trim() ? { cityName: input.cityName.trim() } : {}),
  };
}

export function buildIdentityPatch(
  draft: OnboardingDraft,
  form: IdentityFormState,
  vehicle: CaptainVehicleFormState | null,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    step: "identity",
    fullName: form.fullName.trim(),
    phoneE164: form.phoneE164.trim(),
    persona: form.persona,
    commutePrefs: {
      ...(draft.commutePrefs ?? {}),
      ...(form.employerName.trim()
        ? { employerName: form.employerName.trim() }
        : {}),
      ...(form.designation.trim()
        ? { designation: form.designation.trim() }
        : {}),
    },
  };

  const nic = form.nic.trim();
  if (nic.length >= 5) {
    patch.nic = nic;
  }

  if (form.avatarUrl) {
    patch.avatarUrl = form.avatarUrl;
  }

  if (shouldIncludeHasVehicle(draft.hasVehicle) && vehicle) {
    patch.driverData = buildCaptainDriverDataPatch(draft.driverData, vehicle);
  }

  return patch;
}

export function buildCaptainDriverDataPatch(
  existing: DriverData | null | undefined,
  vehicle: CaptainVehicleFormState,
): DriverData {
  return {
    ...(existing ?? {}),
    brand: vehicle.brand.trim(),
    model: vehicle.model.trim(),
    color: vehicle.color.trim(),
    registrationNumber: vehicle.registrationNumber.trim().toUpperCase(),
    seatsAvailable: vehicle.seatsAvailable,
    vehicleType: existing?.vehicleType ?? "sedan",
  };
}

export function buildPreferencesPatch(
  draft: OnboardingDraft,
  input: {
    commutePrefs: CommutePrefs;
    companyAsRider: CommutePrefs["companyAsRider"];
    companyAsDriver?: CommutePrefs["companyAsDriver"];
  },
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    step: "preferences",
    commutePrefs: input.commutePrefs,
    riderData: {
      ...(draft.riderData ?? {}),
      preferences: {
        ...(draft.riderData?.preferences ?? {}),
        womenPreferred: input.companyAsRider === "all_female",
      },
    } satisfies RiderData,
  };

  if (shouldIncludeHasVehicle(draft.hasVehicle) && input.companyAsDriver) {
    patch.driverData = {
      ...(draft.driverData ?? {}),
      companyPreference: input.companyAsDriver,
    };
  }

  return patch;
}

export function buildFinishPatch(
  draft: OnboardingDraft,
  input: {
    homeArea: string;
    workArea: string;
    homeLat?: number | null;
    homeLng?: number | null;
    workLat?: number | null;
    workLng?: number | null;
    commutePrefs: CommutePrefs;
    companyAsRider: CommutePrefs["companyAsRider"];
    companyAsDriver?: CommutePrefs["companyAsDriver"];
    persona: Persona;
    nic: string;
    vehicle: CaptainVehicleFormState | null;
  },
): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    step: "confirm",
    homeArea: input.homeArea.trim(),
    workArea: input.workArea.trim(),
    commutePrefs: input.commutePrefs,
    persona: input.persona,
    riderData: {
      ...(draft.riderData ?? {}),
      preferences: {
        ...(draft.riderData?.preferences ?? {}),
        womenPreferred: input.companyAsRider === "all_female",
      },
    } satisfies RiderData,
  };

  appendCoordinatePatch(patch, "home", input.homeLat, input.homeLng);
  appendCoordinatePatch(patch, "work", input.workLat, input.workLng);

  const nic = input.nic.trim();
  if (nic.length >= 5) {
    patch.nic = nic;
  }

  if (shouldIncludeHasVehicle(draft.hasVehicle)) {
    patch.driverData = {
      ...(draft.driverData ?? {}),
      ...(input.vehicle
        ? buildCaptainDriverDataPatch(draft.driverData, input.vehicle)
        : {}),
      ...(input.companyAsDriver
        ? { companyPreference: input.companyAsDriver }
        : {}),
    };
  }

  return patch;
}

function appendCoordinatePatch(
  patch: Record<string, unknown>,
  prefix: "home" | "work",
  lat?: number | null,
  lng?: number | null,
) {
  if (typeof lat === "number" && typeof lng === "number") {
    patch[`${prefix}Lat`] = lat;
    patch[`${prefix}Lng`] = lng;
  }
}

export function buildLocationStepPatch(input: {
  homeArea: string;
  workArea: string;
  homeLat?: number | null;
  homeLng?: number | null;
  workLat?: number | null;
  workLng?: number | null;
  commutePrefs: CommutePrefs;
}): Record<string, unknown> {
  const patch: Record<string, unknown> = {
    step: "location",
    homeArea: input.homeArea.trim(),
    workArea: input.workArea.trim(),
    commutePrefs: input.commutePrefs,
  };
  appendCoordinatePatch(patch, "home", input.homeLat, input.homeLng);
  appendCoordinatePatch(patch, "work", input.workLat, input.workLng);
  return patch;
}

export function isIdentityStepValid(
  form: IdentityFormState,
  consentsOk: boolean,
  acceptTerms: boolean,
  acceptPrivacy: boolean,
  isCaptain: boolean,
  vehicle: CaptainVehicleFormState | null,
): boolean {
  return !identityStepBlockReason(
    form,
    consentsOk,
    acceptTerms,
    acceptPrivacy,
    isCaptain,
    vehicle,
  );
}

/** Human-readable reason Continue is disabled on the identity step. */
export function identityStepBlockReason(
  form: IdentityFormState,
  consentsOk: boolean,
  acceptTerms: boolean,
  acceptPrivacy: boolean,
  isCaptain: boolean,
  vehicle: CaptainVehicleFormState | null,
): string | null {
  if (form.fullName.trim().length < 2) {
    return "Enter your full name (at least 2 characters).";
  }
  const phoneDigits = form.phoneE164.replace(/\D/g, "");
  // Accept PK local (03XXXXXXXXX → 11 digits) or E.164 (+92…).
  const phoneOk = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  if (!phoneOk) {
    return "Enter a valid mobile number (e.g. 03001234567).";
  }
  if (!consentsOk && !(acceptTerms && acceptPrivacy)) {
    return "Accept Terms and Privacy to continue.";
  }
  if (isCaptain) {
    if (!vehicle?.brand.trim() || !vehicle?.model.trim()) {
      return "Add your vehicle brand and model.";
    }
    if (!vehicle.registrationNumber.trim()) {
      return "Add your vehicle registration number.";
    }
  }
  return null;
}

export function readEmployerFromPrefs(
  prefs: CommutePrefs | null | undefined,
): { employerName: string; designation: string } {
  return {
    employerName:
      typeof prefs?.employerName === "string" ? prefs.employerName : "",
    designation:
      typeof prefs?.designation === "string" ? prefs.designation : "",
  };
}

export function readCaptainVehicleFromDriverData(
  driverData: DriverData | null | undefined,
): CaptainVehicleFormState {
  return {
    brand: driverData?.brand ?? "",
    model: driverData?.model ?? "",
    color: driverData?.color ?? "",
    registrationNumber: driverData?.registrationNumber ?? "",
    seatsAvailable: driverData?.seatsAvailable ?? driverData?.seats ?? 3,
  };
}
