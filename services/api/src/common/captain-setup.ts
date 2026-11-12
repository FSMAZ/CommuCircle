import { ReviewStatus } from "@prisma/client";

export type CaptainPricingMode = "fixed" | "flexible" | "custom";

export type CaptainVehicle = {
  id: string;
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  registrationNumber?: string | null;
  seatsAvailable?: number;
  year?: number | null;
  presetId?: string;
  photos?: string[];
  fuelType?: string;
  ac?: boolean;
  vehicleIssues?: string | null;
  /** Real-world km per litre / kg / unit. */
  kmPerLiter?: number | null;
  /** Captain's per-km seat charge in PKR. */
  perKmChargePkr?: number | null;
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

export type CaptainSetupDraft = {
  nic: string | null;
  avatarUrl: string | null;
  vehicles: CaptainVehicle[];
  captainProfile?: CaptainProfileExtras | null;
};

export function readCaptainProfileExtras(
  driverData: unknown,
): CaptainProfileExtras {
  const data = (driverData ?? {}) as Record<string, unknown>;
  const raw = data.captainProfile;
  if (!raw || typeof raw !== "object") return {};
  return raw as CaptainProfileExtras;
}

export function normalizeCaptainVehicles(
  driverData: unknown,
): CaptainVehicle[] {
  const data = (driverData ?? {}) as Record<string, unknown>;
  if (Array.isArray(data.vehicles) && data.vehicles.length) {
    return data.vehicles as CaptainVehicle[];
  }
  if (data.brand || data.model) {
    return [
      {
        id: "primary",
        vehicleType: data.vehicleType as string | undefined,
        brand: data.brand as string | undefined,
        model: data.model as string | undefined,
        color: data.color as string | undefined,
        registrationNumber: (data.registrationNumber as string | null) ?? null,
        seatsAvailable:
          (data.seatsAvailable as number | undefined) ??
          (data.seats as number | undefined) ??
          3,
        photos: Array.isArray(
          (data.vehicles as CaptainVehicle[] | undefined)?.[0]?.photos,
        )
          ? ((data.vehicles as CaptainVehicle[])[0].photos ?? [])
          : [],
      },
    ];
  }
  return [];
}

export function mergeCaptainVehicleArrays(
  existing: CaptainVehicle[],
  patch: CaptainVehicle[],
): CaptainVehicle[] {
  const byId = new Map(existing.map((v) => [v.id, { ...v }]));
  for (const incoming of patch) {
    const prev = byId.get(incoming.id);
    if (prev) {
      byId.set(incoming.id, {
        ...prev,
        ...incoming,
        photos:
          incoming.photos !== undefined ? incoming.photos : prev.photos ?? [],
      });
    } else {
      byId.set(incoming.id, { ...incoming, photos: incoming.photos ?? [] });
    }
  }
  return [...byId.values()];
}

export function validateCaptainSetup(
  draft: CaptainSetupDraft,
): string | null {
  if (!draft.vehicles.length) {
    return "Add at least one vehicle.";
  }
  if (!draft.nic || draft.nic.trim().length < 5) {
    return "Add your NIC / CNIC number.";
  }
  if (!draft.avatarUrl?.trim()) {
    return "Add a clear photo of yourself.";
  }
  for (const vehicle of draft.vehicles) {
    if (!vehicle.brand?.trim() || !vehicle.model?.trim()) {
      return "Add brand and model for each vehicle.";
    }
    if (!vehicle.registrationNumber?.trim()) {
      return "Add a registration number for each vehicle.";
    }
    if (!vehicle.photos?.length || vehicle.photos.length < 2) {
      return "Add at least 2 photos for each vehicle.";
    }
  }
  return null;
}

export function captainSubmissionFingerprint(
  draft: CaptainSetupDraft,
): string {
  const payload = {
    nic: draft.nic?.trim() ?? "",
    avatarUrl: draft.avatarUrl?.trim() ?? "",
    vehicles: draft.vehicles.map((v) => ({
      id: v.id,
      brand: v.brand?.trim() ?? "",
      model: v.model?.trim() ?? "",
      color: v.color?.trim() ?? "",
      registrationNumber: v.registrationNumber?.trim().toUpperCase() ?? "",
      seatsAvailable: v.seatsAvailable ?? 0,
      photos: [...(v.photos ?? [])].sort(),
    })),
  };
  return JSON.stringify(payload);
}

export function readStoredCaptainFingerprint(
  driverData: unknown,
): string | null {
  const data = (driverData ?? {}) as Record<string, unknown>;
  return typeof data.captainSubmissionFingerprint === "string"
    ? data.captainSubmissionFingerprint
    : null;
}

export type CaptainReviewUpdate = {
  reviewStatus?: ReviewStatus;
  reviewNote?: null;
  reviewedAt?: null;
  reviewedById?: null;
};

/**
 * Only move review to pending when submission materially changed or first submit.
 * Approved Captains with unchanged data keep approval.
 */
export function resolveCaptainReviewUpdate(input: {
  currentReviewStatus: ReviewStatus;
  hasVehicle: boolean | null;
  previousFingerprint: string | null;
  nextFingerprint: string;
}): CaptainReviewUpdate {
  const unchanged =
    input.previousFingerprint !== null &&
    input.previousFingerprint === input.nextFingerprint;

  if (input.currentReviewStatus === ReviewStatus.approved && unchanged) {
    return {};
  }

  if (unchanged && input.currentReviewStatus === ReviewStatus.pending) {
    return {};
  }

  if (
    unchanged &&
    input.hasVehicle === true &&
    input.currentReviewStatus === ReviewStatus.approved
  ) {
    return {};
  }

  if (
    input.currentReviewStatus === ReviewStatus.not_required &&
    input.hasVehicle !== true
  ) {
    return {
      reviewStatus: ReviewStatus.pending,
      reviewNote: null,
      reviewedAt: null,
      reviewedById: null,
    };
  }

  if (input.currentReviewStatus === ReviewStatus.rejected) {
    return {
      reviewStatus: ReviewStatus.pending,
      reviewNote: null,
      reviewedAt: null,
      reviewedById: null,
    };
  }

  if (!unchanged) {
    return {
      reviewStatus: ReviewStatus.pending,
      reviewNote: null,
      reviewedAt: null,
      reviewedById: null,
    };
  }

  return {};
}

export function mirrorPrimaryVehicleToDriverData(
  vehicles: CaptainVehicle[],
  prev: Record<string, unknown>,
): Record<string, unknown> {
  const primary = vehicles[0];
  return {
    ...prev,
    vehicles,
    ...(primary
      ? {
          vehicleType: primary.vehicleType,
          brand: primary.brand,
          model: primary.model,
          color: primary.color,
          registrationNumber: primary.registrationNumber ?? null,
          seatsAvailable: primary.seatsAvailable ?? 3,
        }
      : {}),
  };
}
