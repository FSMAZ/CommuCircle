import type { Profile, Prisma } from "@prisma/client";

import {
  evaluateCorridorPromotion,
  type CorridorPromotionDraft,
} from "./corridor-promotion-core";

type CorridorRouteBody = {
  home: { address: string; lat: number; lng: number };
  destination: { address: string; lat: number; lng: number };
  seatsAvailable: number;
};

/**
 * Safe profile patch when saving a mapped route — never overwrites existing corridor text.
 */
export function buildSafeProfileCorridorPatch(
  profile: Profile,
  body: CorridorRouteBody,
): Prisma.ProfileUpdateInput {
  const data: Prisma.ProfileUpdateInput = {};
  const driverData = (profile.driverData ?? {}) as {
    seatsAvailable?: number;
    defaultRoute?: { from?: string; to?: string } | null;
  };
  const nextDriver = { ...driverData };

  if (!profile.homeArea?.trim()) {
    data.homeArea = body.home.address.trim();
  }
  if (!profile.workArea?.trim()) {
    data.workArea = body.destination.address.trim();
  }

  if (
    !driverData.defaultRoute?.from?.trim() ||
    !driverData.defaultRoute?.to?.trim()
  ) {
    nextDriver.defaultRoute = {
      from: profile.homeArea?.trim() || body.home.address.trim(),
      to: profile.workArea?.trim() || body.destination.address.trim(),
    };
  }

  if (driverData.seatsAvailable == null) {
    nextDriver.seatsAvailable = body.seatsAvailable;
  }

  if (JSON.stringify(nextDriver) !== JSON.stringify(driverData)) {
    data.driverData = nextDriver as Prisma.InputJsonValue;
  }

  return data;
}

export type CorridorBackfillPreview = {
  eligible: boolean;
  reason?: string;
  draft?: {
    home: { address: string; lat: number; lng: number; radiusMeters: number };
    destination: {
      address: string;
      lat: number;
      lng: number;
      radiusMeters: number;
    };
    stops: Array<{
      address: string;
      lat: number;
      lng: number;
      sequence: number;
    }>;
    seatsAvailable: number;
    scheduleMode: string;
    scheduleDays: string[];
  };
};

function toLegacyPreviewDraft(
  draft: CorridorPromotionDraft,
): CorridorBackfillPreview["draft"] {
  return {
    home: {
      address: draft.home.address,
      lat: draft.home.lat,
      lng: draft.home.lng,
      radiusMeters: 800,
    },
    destination: {
      address: draft.destination.address,
      lat: draft.destination.lat,
      lng: draft.destination.lng,
      radiusMeters: 800,
    },
    stops: draft.stops.map((stop) => ({
      address: stop.address,
      lat: stop.lat,
      lng: stop.lng,
      sequence: stop.sequence,
    })),
    seatsAvailable: draft.seatsAvailable ?? 2,
    scheduleMode: draft.schedule.scheduleMode,
    scheduleDays: draft.schedule.scheduleDays,
  };
}

/**
 * Idempotent corridor → structured route draft (for dry-run / backfill preview).
 * Does not mutate profile or create DB rows.
 */
export function previewCorridorRouteFromProfile(
  profile: Profile,
): CorridorBackfillPreview {
  const evaluation = evaluateCorridorPromotion(profile);
  if (!evaluation.eligible || !evaluation.draft) {
    return {
      eligible: false,
      reason: evaluation.reason ?? "missing_corridor",
    };
  }

  return {
    eligible: true,
    draft: toLegacyPreviewDraft(evaluation.draft),
  };
}
