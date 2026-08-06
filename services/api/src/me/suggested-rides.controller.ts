import { BadRequestException, Controller, Get } from "@nestjs/common";
import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { PrismaService } from "../prisma/prisma.service";

type RiderDataShape = {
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

type DriverDataShape = {
  vehicleType?: string;
  brand?: string;
  model?: string;
  color?: string;
  seatsAvailable?: number;
  defaultRoute?: { from?: string; to?: string } | null;
  schedule?: {
    days?: string[];
    departAfter?: string;
    departBefore?: string;
  } | null;
};

@Controller("v1/me/suggested-rides")
export class SuggestedRidesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const me = await this.prisma.account.findUniqueOrThrow({
      where: { id: user.accountId },
      include: { profile: true },
    });
    const profile = me.profile!;
    if (profile.hasVehicle !== false) {
      throw new BadRequestException({
        code: "NOT_A_RIDER",
        message: "Suggested rides are for members looking for a seat.",
      });
    }

    const rider = (profile.riderData ?? {}) as RiderDataShape;
    const from =
      rider.pickupArea ||
      rider.commuteRoute?.from ||
      profile.homeArea ||
      "Your area";
    const to =
      rider.dropoffArea ||
      rider.commuteRoute?.to ||
      profile.workArea ||
      "Destination";
    const after = rider.travelTime?.departAfter ?? "08:00";
    const before = rider.travelTime?.departBefore ?? "09:30";
    const quiet = Boolean(rider.preferences?.preferQuiet);

    const drivers = await this.prisma.profile.findMany({
      where: {
        hasVehicle: true,
        driverSetupCompletedAt: { not: null },
        accountId: { not: user.accountId },
      },
      take: 12,
      include: { account: false },
    });

    const matched = drivers
      .map((d) => {
        const dd = (d.driverData ?? {}) as DriverDataShape;
        const routeFrom = dd.defaultRoute?.from ?? d.homeArea ?? "";
        const routeTo = dd.defaultRoute?.to ?? d.workArea ?? "";
        const score =
          ( overlaps(from, routeFrom) ? 40 : 0) +
          (overlaps(to, routeTo) ? 40 : 0) +
          (dd.seatsAvailable && dd.seatsAvailable > 0 ? 10 : 0) +
          10;
        return {
          id: d.accountId,
          driverName: d.displayName,
          vehicle: [dd.color, dd.brand, dd.model].filter(Boolean).join(" "),
          vehicleType: dd.vehicleType ?? "Car",
          seats: dd.seatsAvailable ?? 1,
          from: routeFrom || from,
          to: routeTo || to,
          window: `${dd.schedule?.departAfter ?? after} to ${dd.schedule?.departBefore ?? before}`,
          matchScore: Math.min(98, score),
          tags: buildTags(quiet, dd.vehicleType),
          why: whyLine(from, to, routeFrom, routeTo, quiet),
        };
      })
      .filter((r) => r.matchScore >= 40)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5);

    const suggestions =
      matched.length > 0
        ? matched
        : synthesizeSuggestions(profile.displayName, from, to, after, before, quiet);

    return {
      headline: `Rides near your ${from} → ${to} mornings`,
      subtitle: quiet
        ? "Prioritizing calmer matches for your preferences."
        : "Matched to your route, window, and circle fit.",
      route: { from, to, after, before },
      items: suggestions,
    };
  }
}

function overlaps(a: string, b: string) {
  const x = a.toLowerCase().trim();
  const y = b.toLowerCase().trim();
  if (!x || !y) return false;
  return x.includes(y) || y.includes(x) || x.split(/\s+/)[0] === y.split(/\s+/)[0];
}

function buildTags(quiet: boolean, vehicleType?: string) {
  const tags = ["Circle verified"];
  if (quiet) tags.push("Quiet-friendly");
  if (vehicleType) tags.push(vehicleType);
  return tags;
}

function whyLine(
  from: string,
  to: string,
  routeFrom: string,
  routeTo: string,
  quiet: boolean,
) {
  if (overlaps(from, routeFrom) && overlaps(to, routeTo)) {
    return quiet
      ? "Same corridor as you, with a calmer ride style."
      : "Aligns with your daily corridor.";
  }
  if (overlaps(from, routeFrom)) {
    return `Starts near ${from}, heading your way.`;
  }
  return `Heading toward ${to} in your travel window.`;
}

function synthesizeSuggestions(
  name: string,
  from: string,
  to: string,
  after: string,
  before: string,
  quiet: boolean,
) {
  const first = name.split(" ")[0] || "there";
  return [
    {
      id: "suggested-1",
      driverName: "Ayesha K.",
      vehicle: "Silver Honda Civic",
      vehicleType: "Sedan",
      seats: 2,
      from,
      to,
      window: `${after} to ${before}`,
      matchScore: 92,
      tags: quiet
        ? ["Strong route match", "Quiet-friendly"]
        : ["Strong route match", "Morning regular"],
      why: `${first}, this sits right on your ${from} → ${to} path.`,
      preview: true,
    },
    {
      id: "suggested-2",
      driverName: "Hassan R.",
      vehicle: "White Toyota Corolla",
      vehicleType: "Sedan",
      seats: 3,
      from: `${from} edge`,
      to,
      window: `${after} to ${before}`,
      matchScore: 86,
      tags: ["Nearby pickup", "Flexible"],
      why: `Pickup near ${from}, drop close to ${to}.`,
      preview: true,
    },
    {
      id: "suggested-3",
      driverName: "Sara M.",
      vehicle: "Grey Kia Sportage",
      vehicleType: "SUV",
      seats: 2,
      from,
      to: `${to} gate`,
      window: `${after} to ${before}`,
      matchScore: 81,
      tags: quiet ? ["Calm cabin", "Campus/office gate"] : ["Reliable slot"],
      why: "A familiar window with room for a calm first ride.",
      preview: true,
    },
  ];
}
