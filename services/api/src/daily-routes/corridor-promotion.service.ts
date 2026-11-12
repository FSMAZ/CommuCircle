import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  DailyRouteStatus,
  RouteKind,
  RouteOwnerRole,
  RouteStopKind,
  type Profile,
  type Prisma,
} from "@prisma/client";

import { PrismaService } from "../prisma/prisma.service";
import { fetchOsrmDrivingRouteStrict } from "../routing/osrm";
import {
  classifyExistingRoutes,
  evaluateCorridorPromotion,
  promotionFingerprintFromDraft,
  riderRouteFingerprint,
  type CorridorPromotionDraft,
  type CorridorPromotionEvaluation,
  type PromotionSkipReason,
} from "./corridor-promotion-core";
import { corridorFingerprintFromDailyRoute } from "./corridor-fingerprint";

export type PromotionSkippedEntry = {
  accountId: string;
  hasVehicle: boolean | null;
  reason: PromotionSkipReason;
  detectedSources: CorridorPromotionEvaluation["detectedSources"];
};

export type PromotionDryRunEntry = {
  accountId: string;
  hasVehicle: boolean | null;
  wouldCreate: boolean;
  reason?: PromotionSkipReason;
  draft?: CorridorPromotionDraft;
  stopsResolved: number;
  stopsSkipped: number;
  routingUnavailable: boolean;
  detectedSources: CorridorPromotionEvaluation["detectedSources"];
};

export type PromotionDryRunReport = {
  readOnly: true;
  totalInspected: number;
  eligibleCaptains: number;
  eligibleCirclers: number;
  alreadyStructured: number;
  existingDifferentRoute: number;
  unresolvedCoordinates: number;
  missingCorridor: number;
  missingSchedule: number;
  routingUnavailable: number;
  stopsResolved: number;
  stopsSkipped: number;
  routesWouldBeCreated: number;
  entries: PromotionDryRunEntry[];
  skipped: PromotionSkippedEntry[];
};

export type PromotionExecuteResult = {
  dryRun: false;
  created: number;
  skipped: PromotionSkippedEntry[];
  createdRouteIds: string[];
};

export function isCorridorPromotionExecuteEnabled(
  config: ConfigService | { get: (key: string) => string | undefined },
): boolean {
  const raw = config.get("CORRIDOR_PROMOTION_EXECUTE_ENABLED");
  return raw === "true" || raw === "1";
}

@Injectable()
export class CorridorPromotionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async dryRun(options?: {
    limit?: number;
    accountId?: string;
  }): Promise<PromotionDryRunReport> {
    const profiles = await this.loadProfiles(options);
    return this.buildDryRunReport(profiles);
  }

  async promoteOne(
    accountId: string,
    options?: { dryRun?: boolean },
  ): Promise<
    | { dryRun: true; entry: PromotionDryRunEntry }
    | { dryRun: false; created: boolean; routeId?: string; reason?: PromotionSkipReason }
  > {
    const profile = await this.prisma.profile.findUnique({
      where: { accountId },
    });
    if (!profile) {
      return { dryRun: false, created: false, reason: "not_onboarded" };
    }

    const existing = await this.loadExistingRoutes(accountId);
    const evaluation = evaluateCorridorPromotion(profile);
    const entry = await this.buildDryRunEntry(profile, evaluation, existing);

    if (options?.dryRun) {
      return { dryRun: true, entry };
    }

    if (!entry.wouldCreate || !evaluation.draft) {
      return { dryRun: false, created: false, reason: entry.reason };
    }

    const createdRoute = await this.createStructuredRoute(
      accountId,
      evaluation.draft,
    );
    return { dryRun: false, created: true, routeId: createdRoute.id };
  }

  async promoteBatch(options: {
    limit?: number;
    accountId?: string;
    confirm: boolean;
  }): Promise<PromotionDryRunReport | PromotionExecuteResult> {
    if (!options.confirm) {
      throw new Error("Batch promotion requires confirm: true.");
    }
    if (!isCorridorPromotionExecuteEnabled(this.config)) {
      throw new Error(
        "Corridor promotion execute is disabled. Set CORRIDOR_PROMOTION_EXECUTE_ENABLED=true to run batch promotion.",
      );
    }

    const profiles = await this.loadProfiles(options);
    const report = await this.buildDryRunReport(profiles);
    const createdRouteIds: string[] = [];
    const skipped: PromotionSkippedEntry[] = [...report.skipped];

    for (const entry of report.entries) {
      if (!entry.wouldCreate || !entry.draft) continue;
      const createdRoute = await this.createStructuredRoute(
        entry.accountId,
        entry.draft,
      );
      createdRouteIds.push(createdRoute.id);
    }

    return {
      dryRun: false,
      created: createdRouteIds.length,
      skipped,
      createdRouteIds,
    };
  }

  /** Idempotent single-account promotion (setup flows). Does not require execute flag. */
  async ensurePromotedRoute(
    accountId: string,
    profile: Profile,
  ): Promise<{ id: string; commuteRouteId: string } | null> {
    const existing = await this.loadExistingRoutes(accountId);
    const evaluation = evaluateCorridorPromotion(profile);
    const blockReason = classifyExistingRoutes(evaluation, existing);

    if (blockReason === "already_structured") {
      return this.resolveExistingStructuredRoute(evaluation, existing);
    }
    if (blockReason || !evaluation.draft) return null;

    return this.createStructuredRoute(accountId, evaluation.draft);
  }

  private resolveExistingStructuredRoute(
    evaluation: CorridorPromotionEvaluation,
    existing: Awaited<ReturnType<CorridorPromotionService["loadExistingRoutes"]>>,
  ): { id: string; commuteRouteId: string } | null {
    if (!evaluation.draft) return null;
    const fingerprint = promotionFingerprintFromDraft(evaluation.draft);

    if (evaluation.draft.ownerRole === RouteOwnerRole.DRIVER) {
      for (const route of existing.dailyRoutes) {
        if (corridorFingerprintFromDailyRoute(route) === fingerprint) {
          return { id: route.id, commuteRouteId: route.commuteRouteId };
        }
      }
      return null;
    }

    for (const route of existing.riderSavedRoutes) {
      if (riderRouteFingerprint(route) === fingerprint) {
        return { id: route.id, commuteRouteId: route.commuteRouteId };
      }
    }
    return null;
  }

  private async loadProfiles(options?: {
    limit?: number;
    accountId?: string;
  }): Promise<Profile[]> {
    const take = options?.limit ?? 200;
    if (options?.accountId) {
      const profile = await this.prisma.profile.findUnique({
        where: { accountId: options.accountId },
      });
      return profile ? [profile] : [];
    }

    return this.prisma.profile.findMany({
      where: { setupCompletedAt: { not: null } },
      take,
      orderBy: { updatedAt: "desc" },
    });
  }

  private async loadExistingRoutes(accountId: string) {
    const [dailyRoutes, riderSavedRoutes] = await Promise.all([
      this.prisma.dailyRoute.findMany({
        where: { accountId, status: DailyRouteStatus.active },
        include: { stops: true },
      }),
      this.prisma.riderSavedRoute.findMany({
        where: {
          accountId,
          commuteRoute: { status: DailyRouteStatus.active },
        },
      }),
    ]);

    return { dailyRoutes, riderSavedRoutes };
  }

  private async buildDryRunEntry(
    profile: Profile,
    evaluation: CorridorPromotionEvaluation,
    existing: Awaited<ReturnType<CorridorPromotionService["loadExistingRoutes"]>>,
  ): Promise<PromotionDryRunEntry> {
    const blockReason = classifyExistingRoutes(evaluation, existing);
    const osrmUrl = this.config.get<string>("OSRM_URL");
    let routingUnavailable = false;

    if (evaluation.draft && osrmUrl) {
      const geometry = await this.resolvePromotionGeometry(
        evaluation.draft,
        osrmUrl,
      );
      routingUnavailable = geometry == null;
    }

    const reason =
      blockReason ??
      evaluation.reason ??
      (evaluation.eligible ? undefined : "missing_corridor");

    const wouldCreate = evaluation.eligible && !blockReason;

    return {
      accountId: profile.accountId,
      hasVehicle: profile.hasVehicle,
      wouldCreate,
      reason: wouldCreate ? undefined : reason,
      draft: evaluation.draft,
      stopsResolved: evaluation.draft?.stops.length ?? 0,
      stopsSkipped: evaluation.draft?.stopsSkipped.length ?? 0,
      routingUnavailable,
      detectedSources: evaluation.detectedSources,
    };
  }

  private async buildDryRunReport(
    profiles: Profile[],
  ): Promise<PromotionDryRunReport> {
    const entries: PromotionDryRunEntry[] = [];
    const skipped: PromotionSkippedEntry[] = [];

    let eligibleCaptains = 0;
    let eligibleCirclers = 0;
    let alreadyStructured = 0;
    let existingDifferentRoute = 0;
    let unresolvedCoordinates = 0;
    let missingCorridor = 0;
    let missingSchedule = 0;
    let routingUnavailable = 0;
    let stopsResolved = 0;
    let stopsSkipped = 0;
    let routesWouldBeCreated = 0;

    for (const profile of profiles) {
      const existing = await this.loadExistingRoutes(profile.accountId);
      const evaluation = evaluateCorridorPromotion(profile);
      const entry = await this.buildDryRunEntry(profile, evaluation, existing);
      entries.push(entry);

      if (entry.wouldCreate) {
        routesWouldBeCreated += 1;
        if (profile.hasVehicle === true) eligibleCaptains += 1;
        if (profile.hasVehicle === false) eligibleCirclers += 1;
      }

      stopsResolved += entry.stopsResolved;
      stopsSkipped += entry.stopsSkipped;
      if (entry.routingUnavailable) routingUnavailable += 1;

      const reason = entry.reason;
      if (reason === "already_structured") alreadyStructured += 1;
      if (reason === "existing_different_route") existingDifferentRoute += 1;
      if (reason === "unresolved_coordinates") unresolvedCoordinates += 1;
      if (reason === "missing_corridor") missingCorridor += 1;
      if (reason === "missing_schedule") missingSchedule += 1;

      if (reason) {
        skipped.push({
          accountId: profile.accountId,
          hasVehicle: profile.hasVehicle,
          reason,
          detectedSources: entry.detectedSources,
        });
      }
    }

    return {
      readOnly: true,
      totalInspected: profiles.length,
      eligibleCaptains,
      eligibleCirclers,
      alreadyStructured,
      existingDifferentRoute,
      unresolvedCoordinates,
      missingCorridor,
      missingSchedule,
      routingUnavailable,
      stopsResolved,
      stopsSkipped,
      routesWouldBeCreated,
      entries,
      skipped,
    };
  }

  private async resolvePromotionGeometry(
    draft: CorridorPromotionDraft,
    osrmUrl: string,
  ) {
    const points = [
      { lat: draft.home.lat, lng: draft.home.lng },
      ...draft.stops.map((s) => ({ lat: s.lat, lng: s.lng })),
      { lat: draft.destination.lat, lng: draft.destination.lng },
    ];
    return fetchOsrmDrivingRouteStrict(osrmUrl, points);
  }

  private async createStructuredRoute(
    accountId: string,
    draft: CorridorPromotionDraft,
  ): Promise<{ id: string; commuteRouteId: string }> {
    const osrmUrl = this.config.get<string>("OSRM_URL");
    const geometry = osrmUrl
      ? await this.resolvePromotionGeometry(draft, osrmUrl)
      : null;

    if (draft.ownerRole === RouteOwnerRole.DRIVER) {
      return this.createDriverRoute(accountId, draft, geometry);
    }
    return this.createRiderRoute(accountId, draft);
  }

  private async createDriverRoute(
    accountId: string,
    draft: CorridorPromotionDraft,
    geometry: Awaited<ReturnType<typeof fetchOsrmDrivingRouteStrict>>,
  ): Promise<{ id: string; commuteRouteId: string }> {
    const fingerprint = promotionFingerprintFromDraft(draft);
    const existing = await this.prisma.dailyRoute.findMany({
      where: { accountId, status: DailyRouteStatus.active },
      include: { stops: true },
    });
    for (const route of existing) {
      if (corridorFingerprintFromDailyRoute(route) === fingerprint) {
        return { id: route.id, commuteRouteId: route.commuteRouteId };
      }
    }
    if (existing.length > 0) {
      throw new Error("Active daily route already exists with different corridor.");
    }

    return this.prisma.$transaction(async (tx) => {
      const identity = await tx.commuteRoute.create({
        data: {
          accountId,
          ownerRole: RouteOwnerRole.DRIVER,
          status: DailyRouteStatus.active,
        },
      });

      const route = await tx.dailyRoute.create({
        data: {
          commuteRouteId: identity.id,
          accountId,
          name: `${draft.home.address} → ${draft.destination.address}`,
          homeAddress: draft.home.address,
          homeLat: draft.home.lat,
          homeLng: draft.home.lng,
          homeRadiusMeters: 800,
          homeArrivalTime: draft.schedule.homeArrivalTime,
          destAddress: draft.destination.address,
          destLat: draft.destination.lat,
          destLng: draft.destination.lng,
          destRadiusMeters: 800,
          destArrivalTime: draft.schedule.destArrivalTime,
          seatsAvailable: draft.seatsAvailable ?? 2,
          routeKind: RouteKind.fixed,
          scheduleMode: draft.schedule.scheduleMode,
          scheduleDays: draft.schedule.scheduleDays,
          encodedPolyline: geometry?.encodedPolyline ?? null,
          distanceMeters: geometry?.distanceMeters ?? null,
          durationSeconds: geometry?.durationSeconds ?? null,
          status: DailyRouteStatus.active,
          stops: {
            create: draft.stops.map((stop, index) => ({
              kind: RouteStopKind.pickup,
              sequence: index,
              address: stop.address,
              lat: stop.lat,
              lng: stop.lng,
              radiusMeters: 800,
            })),
          },
        },
        select: { id: true, commuteRouteId: true },
      });

      return { id: route.id, commuteRouteId: route.commuteRouteId };
    });
  }

  private async createRiderRoute(
    accountId: string,
    draft: CorridorPromotionDraft,
  ): Promise<{ id: string; commuteRouteId: string }> {
    const fingerprint = promotionFingerprintFromDraft(draft);
    const existing = await this.prisma.riderSavedRoute.findMany({
      where: {
        accountId,
        commuteRoute: { status: DailyRouteStatus.active },
      },
    });
    for (const route of existing) {
      if (riderRouteFingerprint(route) === fingerprint) {
        return { id: route.id, commuteRouteId: route.commuteRouteId };
      }
    }
    if (existing.length > 0) {
      throw new Error("Active rider saved route already exists with different corridor.");
    }

    return this.prisma.$transaction(async (tx) => {
      const identity = await tx.commuteRoute.create({
        data: {
          accountId,
          ownerRole: RouteOwnerRole.RIDER,
          status: DailyRouteStatus.active,
        },
      });

      const saved = await tx.riderSavedRoute.create({
        data: {
          commuteRouteId: identity.id,
          accountId,
          name: `${draft.home.address} → ${draft.destination.address}`,
          homeAddress: draft.home.address,
          homeLat: draft.home.lat,
          homeLng: draft.home.lng,
          destAddress: draft.destination.address,
          destLat: draft.destination.lat,
          destLng: draft.destination.lng,
        },
        select: { id: true, commuteRouteId: true },
      });

      return { id: saved.id, commuteRouteId: saved.commuteRouteId };
    });
  }
}
