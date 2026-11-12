import { Prisma } from "@prisma/client";

import { deepMergeJson } from "./json-merge";
import { sanitizePlainText } from "./text-sanitize";

/** Never downgrade an existing Captain to Circler via profile/onboarding PATCH. */
export function shouldApplyHasVehiclePatch(
  currentHasVehicle: boolean | null | undefined,
  nextHasVehicle: boolean,
): boolean {
  if (currentHasVehicle === true && nextHasVehicle === false) return false;
  return true;
}

/**
 * Apply a trimmed string only when non-empty — never overwrite with blank values.
 * Returns undefined when the patch should be skipped.
 */
export function applyOptionalTrimmedString(
  incoming: string | null | undefined,
): string | undefined {
  if (incoming === undefined || incoming === null) return undefined;
  const trimmed = sanitizePlainText(incoming);
  if (!trimmed) return undefined;
  return trimmed;
}

/**
 * Update NIC only when a valid value is provided. Never clear an existing NIC.
 */
export function applyNicPatch(
  incoming: string | undefined,
): string | undefined {
  if (incoming === undefined) return undefined;
  const trimmed = incoming.trim();
  if (trimmed.length >= 5) return trimmed;
  return undefined;
}

export function mergeProfileJsonFields(
  profile: {
    driverData: unknown;
    riderData: unknown;
    commutePrefs: unknown;
    paymentPrefs?: unknown;
  },
  body: {
    driverData?: Record<string, unknown> | null;
    riderData?: Record<string, unknown> | null;
    commutePrefs?: Record<string, unknown> | null;
    paymentPrefs?: Record<string, unknown> | null;
  },
): {
  driverData?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  riderData?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  commutePrefs?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  paymentPrefs?: Prisma.InputJsonValue | typeof Prisma.DbNull;
} {
  const result: {
    driverData?: Prisma.InputJsonValue | typeof Prisma.DbNull;
    riderData?: Prisma.InputJsonValue | typeof Prisma.DbNull;
    commutePrefs?: Prisma.InputJsonValue | typeof Prisma.DbNull;
    paymentPrefs?: Prisma.InputJsonValue | typeof Prisma.DbNull;
  } = {};

  if (body.driverData !== undefined) {
    result.driverData =
      body.driverData === null
        ? Prisma.DbNull
        : (deepMergeJson(profile.driverData, body.driverData) as Prisma.InputJsonValue);
  }
  if (body.riderData !== undefined) {
    result.riderData =
      body.riderData === null
        ? Prisma.DbNull
        : (deepMergeJson(profile.riderData, body.riderData) as Prisma.InputJsonValue);
  }
  if (body.commutePrefs !== undefined) {
    result.commutePrefs =
      body.commutePrefs === null
        ? Prisma.DbNull
        : (deepMergeJson(
            profile.commutePrefs,
            body.commutePrefs,
          ) as Prisma.InputJsonValue);
  }
  if (body.paymentPrefs !== undefined) {
    result.paymentPrefs =
      body.paymentPrefs === null
        ? Prisma.DbNull
        : (deepMergeJson(
            profile.paymentPrefs,
            body.paymentPrefs,
          ) as Prisma.InputJsonValue);
  }

  return result;
}
