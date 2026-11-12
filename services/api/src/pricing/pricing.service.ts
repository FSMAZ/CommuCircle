import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  FareOfferStatus,
  FuelKind,
  type Prisma,
} from "@prisma/client";
import { BlocksService } from "../blocks/blocks.service";
import { PrismaService } from "../prisma/prisma.service";
import {
  RealtimeEvents,
  RealtimePublisher,
} from "../realtime/realtime.publisher";
import { fetchOsrmDrivingRoute, type LatLng } from "../routing/osrm";
import {
  calculateFare,
  passengerView,
  quoteCustomFare,
  type FareResult,
  type PickupBand,
  type PricingPolicyInput,
  type StrategySpec,
  type VehicleProfile,
} from "./fare-formula";
import type {
  EstimateFareDto,
  SetFuelPriceDto,
  SimulateFareDto,
  SubmitOfferDto,
} from "./pricing.dto";

const STRATEGIES = new Set([
  "competitive",
  "balanced",
  "fair",
  "priority",
  "premium",
]);

@Injectable()
export class PricingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly blocks: BlocksService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async listFuelPrices() {
    const policy = await this.requirePolicy();
    const kinds = Object.values(FuelKind);
    const items = [];
    for (const fuelKind of kinds) {
      const row = await this.latestFuel(fuelKind);
      if (!row) continue;
      items.push(this.fuelView(row, policy.staleFuelHours));
    }
    return { items, demandEnabled: policy.demandEnabled, policyVersion: policy.version };
  }

  async listVehicles() {
    const rows = await this.prisma.vehiclePricingProfile.findMany({
      where: { enabled: true },
      orderBy: { label: "asc" },
    });
    return { items: rows.map((row) => this.vehicleView(row)) };
  }

  async estimate(accountId: string, body: EstimateFareDto) {
    const built = await this.build(accountId, body, null);
    const saved = await this.prisma.fareCalculation.create({
      data: built.data,
    });
    const profile = await this.prisma.profile.findUnique({
      where: { accountId },
      select: { hasVehicle: true },
    });
    return this.calculationResponse(
      saved.id,
      built.result,
      built.meta,
      profile?.hasVehicle === true,
    );
  }

  async simulate(accountId: string, body: SimulateFareDto) {
    const built = await this.build(
      accountId,
      body,
      body.demandMultiplier ?? null,
      body.fuelPricePkr,
      body.demandMultiplier != null,
    );
    return {
      saved: false,
      ...this.calculationResponse("preview", built.result, built.meta, true),
    };
  }

  async previewCustom(
    accountId: string,
    calculationId: string,
    amountPkr: number,
    acknowledged: boolean,
  ) {
    const loaded = await this.ownedCalculation(accountId, calculationId);
    const quote = quoteCustomFare({
      amountPkr,
      acknowledged,
      minimumDriverEarningPkr: loaded.minimumDriverEarningPkr,
      result: loaded.result,
      policy: loaded.policy,
    });
    return quote;
  }

  async submitOffer(accountId: string, body: SubmitOfferDto) {
    if (Boolean(body.strategy) === Boolean(body.customPkr != null)) {
      throw new BadRequestException({
        code: "OFFER_CHOICE",
        message: "Choose one suggested fare or enter one custom amount.",
      });
    }
    const loaded = await this.ownedCalculation(accountId, body.calculationId);
    if (!loaded.result.eligible) {
      throw new BadRequestException({
        code: "NOT_ELIGIBLE",
        message: loaded.result.warnings[0] ?? "This trip cannot be offered.",
      });
    }
    const route = await this.prisma.dailyRoute.findFirst({
      where: { id: body.routeId, status: "active" },
      select: { accountId: true },
    });
    if (!route) {
      throw new NotFoundException({
        code: "ROUTE_NOT_FOUND",
        message: "That person is not available.",
      });
    }
    if (route.accountId === accountId) {
      throw new BadRequestException({
        code: "SELF_OFFER",
        message: "You cannot offer a fare to yourself.",
      });
    }
    const [me, peer] = await Promise.all([
      this.prisma.profile.findUnique({
        where: { accountId },
        select: { hasVehicle: true },
      }),
      this.prisma.profile.findUnique({
        where: { accountId: route.accountId },
        select: { hasVehicle: true },
      }),
    ]);
    if (me?.hasVehicle !== true) {
      throw new ForbiddenException({
        code: "DRIVER_ONLY",
        message: "Only a Captain can submit a fare offer.",
      });
    }
    if (peer?.hasVehicle === true) {
      throw new BadRequestException({
        code: "PEER_NOT_RIDER",
        message: "Fare offers go to a Circler on the corridor, not another Captain.",
      });
    }
    const driverAccountId = accountId;
    const riderAccountId = route.accountId;
    await this.blocks.assertNotBlocked(driverAccountId, riderAccountId);

    let submitted = 0;
    let strategy: string | null = null;
    let suggested: number | null = null;
    let driverNet = 0;
    let platformFee = 0;
    let custom = false;
    if (body.strategy) {
      const option = loaded.result.options.find((item) => item.code === body.strategy);
      if (!option) {
        throw new BadRequestException({
          code: "OPTION_UNAVAILABLE",
          message: "That suggested fare is not available for this trip.",
        });
      }
      submitted = option.farePkr;
      strategy = option.code;
      suggested = option.farePkr;
      driverNet = option.driverNetPkr;
      platformFee = option.platformFeePkr;
    } else {
      const quote = quoteCustomFare({
        amountPkr: body.customPkr ?? 0,
        acknowledged: Boolean(body.acknowledged),
        minimumDriverEarningPkr: loaded.minimumDriverEarningPkr,
        result: loaded.result,
        policy: loaded.policy,
      });
      if (!quote.ok) {
        throw new BadRequestException({
          code: quote.code,
          message: quote.message,
          preview: quote.preview ?? null,
        });
      }
      submitted = quote.farePkr;
      custom = true;
      driverNet = quote.driverNetPkr;
      platformFee = quote.platformFeePkr;
    }

    if (body.rideRequestId) {
      const request = await this.prisma.rideRequest.findFirst({
        where: {
          id: body.rideRequestId,
          riderAccountId,
          driverAccountId,
        },
        select: { id: true },
      });
      if (!request) {
        throw new BadRequestException({
          code: "REQUEST_MISMATCH",
          message: "That seat request is not between you and this rider.",
        });
      }
    }

    const existing = await this.prisma.rideFareOffer.findUnique({
      where: { idempotencyKey: body.idempotencyKey },
    });
    if (existing) {
      if (existing.driverAccountId !== driverAccountId) {
        throw new ForbiddenException({
          code: "NOT_PARTICIPANT",
          message: "That offer key belongs to someone else.",
        });
      }
      return this.serializeOffer(existing, driverAccountId);
    }

    const expiresAt = new Date(Date.now() + loaded.offerTtlMinutes * 60_000);
    const created = await this.prisma.rideFareOffer.create({
      data: {
        calculationId: body.calculationId,
        idempotencyKey: body.idempotencyKey,
        riderAccountId,
        driverAccountId,
        rideRequestId: body.rideRequestId ?? null,
        strategy,
        custom,
        submittedPkr: submitted,
        suggestedPkr: suggested,
        driverNetPkr: driverNet,
        platformFeePkr: platformFee,
        expiresAt,
      },
    });
    this.emitOffer(created);
    return this.serializeOffer(created, driverAccountId);
  }

  async listOffers(accountId: string) {
    await this.expireStale(accountId);
    const rows = await this.prisma.rideFareOffer.findMany({
      where: {
        OR: [{ riderAccountId: accountId }, { driverAccountId: accountId }],
      },
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { calculation: true },
    });
    return {
      items: rows.map((row) => this.serializeOffer(row, accountId)),
    };
  }

  async getOffer(accountId: string, id: string) {
    const row = await this.findParticipantOffer(accountId, id);
    return this.serializeOffer(row, accountId);
  }

  async accept(riderAccountId: string, id: string) {
    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const current = await tx.rideFareOffer.findUnique({ where: { id } });
      if (!current) {
        throw new NotFoundException({
          code: "OFFER_NOT_FOUND",
          message: "Offer not found.",
        });
      }
      if (current.riderAccountId !== riderAccountId) {
        throw new ForbiddenException({
          code: "NOT_PARTICIPANT",
          message: "Only the rider can accept this offer.",
        });
      }
      if (current.status === FareOfferStatus.accepted) {
        return current;
      }
      if (current.expiresAt <= now || current.status === FareOfferStatus.expired) {
        await tx.rideFareOffer.update({
          where: { id },
          data: { status: FareOfferStatus.expired },
        });
        throw new BadRequestException({
          code: "OFFER_EXPIRED",
          message: "This offer has expired.",
        });
      }
      const claimed = await tx.rideFareOffer.updateMany({
        where: { id, status: FareOfferStatus.pending, expiresAt: { gt: now } },
        data: {
          status: FareOfferStatus.accepted,
          acceptedAt: now,
          lockedFarePkr: current.submittedPkr,
        },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException({
          code: "OFFER_CLOSED",
          message: "This offer is no longer open.",
        });
      }
      return tx.rideFareOffer.findUniqueOrThrow({ where: { id } });
    });
    this.emitOffer(updated);
    return this.serializeOffer(updated, riderAccountId);
  }

  async reject(riderAccountId: string, id: string) {
    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.rideFareOffer.updateMany({
        where: {
          id,
          riderAccountId,
          status: FareOfferStatus.pending,
          expiresAt: { gt: now },
        },
        data: { status: FareOfferStatus.rejected, rejectedAt: now },
      });
      if (claimed.count !== 1) {
        const current = await tx.rideFareOffer.findUnique({ where: { id } });
        if (!current || current.riderAccountId !== riderAccountId) {
          throw new NotFoundException({
            code: "OFFER_NOT_FOUND",
            message: "Offer not found.",
          });
        }
        throw new BadRequestException({
          code: "OFFER_CLOSED",
          message: "This offer is no longer open.",
        });
      }
      return tx.rideFareOffer.findUniqueOrThrow({ where: { id } });
    });
    this.emitOffer(updated);
    return this.serializeOffer(updated, riderAccountId);
  }

  async setFuelPrice(actorAccountId: string, body: SetFuelPriceDto) {
    const created = await this.prisma.fuelPrice.create({
      data: {
        fuelKind: body.fuelKind,
        pricePkr: body.pricePkr,
        unit: body.unit.trim(),
        source: body.source.trim(),
        region: body.region?.trim() || "Pakistan",
        effectiveAt: new Date(),
        verifiedAt: new Date(),
        createdByAccountId: actorAccountId,
      },
    });
    await this.audit(actorAccountId, "fuel_price.set", "fuel_price", created.id, {
      fuelKind: body.fuelKind,
      pricePkr: body.pricePkr,
      source: body.source,
    });
    const policy = await this.requirePolicy();
    return this.fuelView(created, policy.staleFuelHours);
  }

  async metrics() {
    const grouped = await this.prisma.rideFareOffer.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const counts = Object.fromEntries(
      grouped.map((row) => [row.status, row._count._all]),
    ) as Record<string, number>;
    const accepted = counts.accepted ?? 0;
    const rejected = counts.rejected ?? 0;
    const expired = counts.expired ?? 0;
    const decided = accepted + rejected + expired;
    const averages = await this.prisma.fareCalculation.aggregate({
      _avg: { tripKm: true, pickupKm: true },
      _count: { _all: true },
    });
    const nets = await this.prisma.rideFareOffer.aggregate({
      where: { status: FareOfferStatus.accepted },
      _avg: { driverNetPkr: true, submittedPkr: true },
    });
    return {
      calculations: averages._count._all,
      averageTripKm: averages._avg.tripKm,
      averagePickupKm: averages._avg.pickupKm,
      offers: counts,
      riderAcceptanceRate: decided ? accepted / decided : null,
      averageAcceptedFarePkr: nets._avg.submittedPkr,
      averageDriverNetPkr: nets._avg.driverNetPkr,
      estimatedVersusActualKm: null,
      note: "Actual driven distance is not recorded, so estimated versus actual is empty. Traffic is not applied.",
    };
  }

  private async build(
    accountId: string,
    body: EstimateFareDto,
    demandSignal: number | null,
    fuelOverride?: number,
    forceDemand = false,
  ) {
    const policyRow = await this.requirePolicy();
    const policy = this.policyInput(policyRow);
    if (forceDemand) policy.demandEnabled = true;
    const vehicleRow = await this.prisma.vehiclePricingProfile.findFirst({
      where: { code: body.vehicleCode, enabled: true },
    });
    if (!vehicleRow) {
      throw new NotFoundException({
        code: "VEHICLE_NOT_FOUND",
        message: "That vehicle profile is not available.",
      });
    }
    const vehicle = this.toVehicle(vehicleRow);
    const fuelRow = await this.latestFuel(vehicle.fuelKind);
    if (!fuelRow) {
      throw new BadRequestException({
        code: "FUEL_PRICE_MISSING",
        message: `No verified ${vehicle.fuelKind} price is configured.`,
      });
    }
    const fuel = this.fuelView(fuelRow, policyRow.staleFuelHours);
    const price = fuelOverride && fuelOverride > 0 ? fuelOverride : fuel.pricePkr;
    const trip = await this.roadLeg(body.origin, body.destination);
    const pickup = body.driverLocation
      ? await this.roadLeg(body.driverLocation, body.origin)
      : null;
    const result = calculateFare({
      vehicle,
      fuelPricePkr: price,
      trip,
      pickup,
      tollsPkr: body.tollsPkr ?? 0,
      demandMultiplier: demandSignal,
      policy,
    });
    const quality =
      trip.quality === "road" && (!pickup || pickup.quality === "road")
        ? "road"
        : "approximate";
    return {
      result,
      policy,
      offerTtlMinutes: policyRow.offerTtlMinutes,
      minimumDriverEarningPkr: vehicle.minimumDriverEarningPkr,
      meta: {
        fuel,
        fuelStale: fuelOverride ? true : fuel.stale,
        vehicle,
        policyVersion: policy.version,
        distanceQuality: quality,
      },
      data: {
        accountId,
        policyVersion: policy.version,
        vehicleCode: vehicle.code,
        vehicleVersion: vehicle.version,
        fuelKind: vehicle.fuelKind,
        fuelPricePkr: price,
        fuelUnit: fuel.unit,
        fuelSource: fuelOverride ? "simulator" : fuel.source,
        fuelEffectiveAt: new Date(fuel.effectiveAt),
        fuelStale: fuelOverride ? true : fuel.stale,
        distanceQuality: quality,
        traffic: "unavailable",
        pickupKm: result.pickup?.distanceKm ?? 0,
        pickupMinutes: result.pickup?.durationMinutes ?? 0,
        tripKm: result.trip.distanceKm,
        tripMinutes: result.trip.durationMinutes,
        demandMultiplier: result.demandMultiplier,
        demandApplied: result.demandApplied,
        tollsPkr: result.tollsPkr,
        eligible: result.eligible,
        breakdown: {
          ...result,
          minimumDriverEarningPkr: vehicle.minimumDriverEarningPkr,
        } as unknown as Prisma.InputJsonValue,
        options: result.options as unknown as Prisma.InputJsonValue,
      },
    };
  }

  private async roadLeg(from: LatLng, to: LatLng) {
    const osrmUrl = this.config.get<string>("OSRM_URL")?.trim() || undefined;
    const routed = await fetchOsrmDrivingRoute(osrmUrl, [from, to]);
    return {
      distanceKm: routed.distanceMeters / 1000,
      durationMinutes: routed.durationSeconds / 60,
      quality: routed.provider === "osrm" ? ("road" as const) : ("approximate" as const),
    };
  }

  private async requirePolicy() {
    const row = await this.prisma.pricingPolicy.findFirst({
      where: { active: true },
      orderBy: { version: "desc" },
    });
    if (!row) {
      throw new BadRequestException({
        code: "PRICING_NOT_CONFIGURED",
        message: "No active pricing policy is published.",
      });
    }
    return row;
  }

  private policyInput(row: {
    version: number;
    commissionRate: number;
    roundToPkr: number;
    minFarePkr: number;
    maxFarePkr: number;
    maxPickupKm: number;
    demandEnabled: boolean;
    demandMin: number;
    demandMax: number;
    pickupBands: Prisma.JsonValue;
    strategies: Prisma.JsonValue;
  }): PricingPolicyInput {
    return {
      version: row.version,
      commissionRate: row.commissionRate,
      roundToPkr: row.roundToPkr,
      minFarePkr: row.minFarePkr,
      maxFarePkr: row.maxFarePkr,
      maxPickupKm: row.maxPickupKm,
      demandEnabled: row.demandEnabled,
      demandMin: row.demandMin,
      demandMax: row.demandMax,
      pickupBands: parseBands(row.pickupBands),
      strategies: parseStrategies(row.strategies),
    };
  }

  private async latestFuel(fuelKind: FuelKind) {
    return this.prisma.fuelPrice.findFirst({
      where: { fuelKind, effectiveAt: { lte: new Date() } },
      orderBy: { effectiveAt: "desc" },
    });
  }

  private fuelView(
    row: {
      fuelKind: FuelKind;
      pricePkr: number;
      unit: string;
      source: string;
      region: string | null;
      effectiveAt: Date;
      verifiedAt: Date;
    },
    staleHours: number,
  ) {
    const ageMs = Date.now() - row.verifiedAt.getTime();
    const stale = ageMs > staleHours * 3_600_000;
    return {
      fuelKind: row.fuelKind,
      pricePkr: row.pricePkr,
      unit: row.unit,
      source: row.source,
      region: row.region,
      effectiveAt: row.effectiveAt.toISOString(),
      verifiedAt: row.verifiedAt.toISOString(),
      stale,
      live: false,
    };
  }

  private toVehicle(row: {
    code: string;
    label: string;
    fuelKind: FuelKind;
    kmPerUnit: number;
    maintenancePkrPerKm: number;
    depreciationPkrPerKm: number;
    driverTimePkrPerMinute: number;
    baseFarePkr: number;
    minimumFarePkr: number;
    minimumDriverEarningPkr: number;
    seats: number;
    version: number;
  }): VehicleProfile {
    return {
      code: row.code,
      label: row.label,
      fuelKind: row.fuelKind,
      kmPerUnit: row.kmPerUnit,
      maintenancePkrPerKm: row.maintenancePkrPerKm,
      depreciationPkrPerKm: row.depreciationPkrPerKm,
      driverTimePkrPerMinute: row.driverTimePkrPerMinute,
      baseFarePkr: row.baseFarePkr,
      minimumFarePkr: row.minimumFarePkr,
      minimumDriverEarningPkr: row.minimumDriverEarningPkr,
      seats: row.seats,
      version: row.version,
    };
  }

  private vehicleView(row: {
    code: string;
    label: string;
    fuelKind: FuelKind;
    kmPerUnit: number;
    seats: number;
    minimumFarePkr: number;
    version: number;
  }) {
    return {
      code: row.code,
      label: row.label,
      fuelKind: row.fuelKind,
      kmPerUnit: row.kmPerUnit,
      seats: row.seats,
      minimumFarePkr: row.minimumFarePkr,
      version: row.version,
    };
  }

  private calculationResponse(
    id: string,
    result: FareResult,
    meta: {
      fuel: ReturnType<PricingService["fuelView"]>;
      fuelStale: boolean;
      vehicle: VehicleProfile;
      policyVersion: number;
      distanceQuality: string;
    },
    includeDriver = true,
  ) {
    return {
      id,
      policyVersion: meta.policyVersion,
      vehicle: { code: meta.vehicle.code, label: meta.vehicle.label },
      fuel: { ...meta.fuel, stale: meta.fuelStale },
      traffic: "unavailable",
      distanceQuality: meta.distanceQuality,
      eligible: result.eligible,
      warnings: result.warnings,
      passenger: passengerView(result),
      driver: includeDriver
        ? {
            operatingCostPkr: result.operatingCostPkr,
            pickupBand: result.pickupBand,
            pickupCompensationPkr: result.pickupCompensationPkr,
            options: result.options,
          }
        : null,
    };
  }

  private async ownedCalculation(accountId: string, id: string) {
    const row = await this.prisma.fareCalculation.findUnique({ where: { id } });
    if (!row || row.accountId !== accountId) {
      throw new NotFoundException({
        code: "CALCULATION_NOT_FOUND",
        message: "Fare calculation not found.",
      });
    }
    const policyRow = await this.prisma.pricingPolicy.findFirst({
      where: { version: row.policyVersion },
    });
    if (!policyRow) {
      throw new BadRequestException({
        code: "PRICING_NOT_CONFIGURED",
        message: "The policy for this calculation is missing.",
      });
    }
    const result = row.breakdown as unknown as FareResult & {
      minimumDriverEarningPkr?: number;
    };
    return {
      result,
      policy: this.policyInput(policyRow),
      offerTtlMinutes: policyRow.offerTtlMinutes,
      minimumDriverEarningPkr: result.minimumDriverEarningPkr ?? 0,
    };
  }

  private async expireStale(accountId: string) {
    await this.prisma.rideFareOffer.updateMany({
      where: {
        status: FareOfferStatus.pending,
        expiresAt: { lte: new Date() },
        OR: [{ riderAccountId: accountId }, { driverAccountId: accountId }],
      },
      data: { status: FareOfferStatus.expired },
    });
  }

  private async findParticipantOffer(accountId: string, id: string) {
    const row = await this.prisma.rideFareOffer.findUnique({ where: { id } });
    if (
      !row ||
      (row.riderAccountId !== accountId && row.driverAccountId !== accountId)
    ) {
      throw new NotFoundException({
        code: "OFFER_NOT_FOUND",
        message: "Offer not found.",
      });
    }
    if (row.status === FareOfferStatus.pending && row.expiresAt <= new Date()) {
      return this.prisma.rideFareOffer.update({
        where: { id },
        data: { status: FareOfferStatus.expired },
      });
    }
    return row;
  }

  private serializeOffer(
    row: {
      id: string;
      riderAccountId: string;
      driverAccountId: string;
      status: FareOfferStatus;
      strategy: string | null;
      custom: boolean;
      submittedPkr: number;
      driverNetPkr: number;
      platformFeePkr: number;
      lockedFarePkr: number | null;
      expiresAt: Date;
      rideRequestId: string | null;
      createdAt: Date;
      calculation?: {
        tripKm: number;
        tripMinutes: number;
        pickupKm: number;
        pickupMinutes: number;
        vehicleCode: string;
        distanceQuality: string;
        tollsPkr: number;
      } | null;
    },
    viewerId: string,
  ) {
    const driver = viewerId === row.driverAccountId;
    const locked = row.status === FareOfferStatus.accepted;
    return {
      id: row.id,
      status: row.status,
      role: driver ? "driver" : "rider",
      strategy: row.strategy,
      custom: row.custom,
      farePkr: locked && row.lockedFarePkr != null ? row.lockedFarePkr : row.submittedPkr,
      locked: locked,
      estimate: !locked,
      expiresAt: row.expiresAt.toISOString(),
      rideRequestId: row.rideRequestId,
      createdAt: row.createdAt.toISOString(),
      tripKm: row.calculation?.tripKm ?? null,
      tripMinutes: row.calculation?.tripMinutes ?? null,
      pickupKm: row.calculation?.pickupKm ?? null,
      pickupMinutes: row.calculation?.pickupMinutes ?? null,
      vehicleCode: row.calculation?.vehicleCode ?? null,
      distanceQuality: row.calculation?.distanceQuality ?? null,
      tollsPkr: row.calculation?.tollsPkr ?? null,
      driver: driver
        ? { netPkr: row.driverNetPkr, platformFeePkr: row.platformFeePkr }
        : null,
    };
  }

  private emitOffer(row: { id: string; riderAccountId: string; driverAccountId: string; status: FareOfferStatus; submittedPkr: number; lockedFarePkr: number | null }) {
    this.realtime.emitToUsers(
      [row.riderAccountId, row.driverAccountId],
      RealtimeEvents.fareOffer,
      {
        id: row.id,
        status: row.status,
        farePkr: row.lockedFarePkr ?? row.submittedPkr,
      },
    );
  }

  private async audit(
    actorAccountId: string,
    action: string,
    entity: string,
    entityId: string,
    detail: Prisma.InputJsonValue,
  ) {
    await this.prisma.pricingAuditLog.create({
      data: { actorAccountId, action, entity, entityId, detail },
    });
  }
}

function parseBands(value: Prisma.JsonValue): PickupBand[] {
  if (!Array.isArray(value) || !value.length) {
    throw new BadRequestException({
      code: "PRICING_POLICY_INVALID",
      message: "Pickup bands are missing from the pricing policy.",
    });
  }
  return value.map((item) => {
    const band = item as PickupBand;
    if (typeof band.factor !== "number" || typeof band.label !== "string") {
      throw new BadRequestException({
        code: "PRICING_POLICY_INVALID",
        message: "A pickup band is invalid.",
      });
    }
    return {
      maxKm: band.maxKm == null ? null : Number(band.maxKm),
      factor: band.factor,
      label: band.label,
      eligible: Boolean(band.eligible),
    };
  });
}

function parseStrategies(value: Prisma.JsonValue): StrategySpec[] {
  if (!Array.isArray(value) || !value.length) {
    throw new BadRequestException({
      code: "PRICING_POLICY_INVALID",
      message: "Fare strategies are missing from the pricing policy.",
    });
  }
  return value.map((item) => {
    const strategy = item as StrategySpec;
    if (!STRATEGIES.has(strategy.code) || typeof strategy.netMultiple !== "number") {
      throw new BadRequestException({
        code: "PRICING_POLICY_INVALID",
        message: "A fare strategy is invalid.",
      });
    }
    return strategy;
  });
}
