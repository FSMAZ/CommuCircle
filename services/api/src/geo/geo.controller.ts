import {
  BadRequestException,
  Controller,
  Get,
  Query,
  ServiceUnavailableException,
} from "@nestjs/common";

import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { BoardingPointsService } from "./boarding-points.service";
import {
  buildNominatimReverseUrl,
  buildNominatimSearchUrl,
  formatPinAddress,
  mergeStreetIntoLabel,
  normalizeNominatimReverse,
  normalizeNominatimResults,
  type NominatimReverseResult,
  type NominatimSearchResult,
} from "./nominatim";
import {
  buildPhotonReverseUrl,
  buildPhotonSearchUrl,
  isBroadAreaQuery,
  mergePhotonResults,
  normalizePhotonFeatures,
  pickNumberedAreaHits,
  rankAreaPlaces,
  streetNameNearPin,
} from "./photon-search";

const SEARCH_INTERVAL_MS = 350;
const REVERSE_INTERVAL_MS = 1000;
const lastSearchAt = new Map<string, number>();
const lastReverseAt = new Map<string, number>();

function parseCoord(raw: string | undefined): number | undefined {
  if (raw == null || raw === "") return undefined;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : undefined;
}

const GEO_HEADERS = {
  Accept: "application/json",
  "Accept-Language": "en",
  "User-Agent": "CommuCircle/1.0 (location onboarding; contact@commucircle.com)",
};

async function searchPhoton(query: string, limit: number) {
  try {
    const response = await fetch(buildPhotonSearchUrl(query, limit), {
      headers: GEO_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      features?: Parameters<typeof normalizePhotonFeatures>[0];
    };
    return normalizePhotonFeatures(payload.features ?? []);
  } catch {
    return [];
  }
}

/** Numbered parts of a one-word area, for example Korangi 4 and Korangi 5. */
async function numberedAreaVariants(query: string) {
  const wordCount = query.trim().split(/\s+/).length;
  if (!isBroadAreaQuery(query) || wordCount !== 1) return [];
  const area = query.trim().toLowerCase();
  const wanted = ["2", "4", "5", "6"];
  const [loose, ...perNumber] = await Promise.all([
    searchPhoton(`${query} no`, 4),
    ...wanted.map((number) => searchPhoton(`${query} ${number}`, 2)),
  ]);
  const looseAreas = loose.filter((hit) =>
    (hit.label.split(",")[0] ?? "").toLowerCase().includes(area),
  );
  const numbered = wanted.flatMap((number, index) =>
    pickNumberedAreaHits(query, number, perNumber[index] ?? [], 2),
  );
  return mergePhotonResults(looseAreas, numbered);
}

@Controller("v1/geo")
export class GeoController {
  constructor(private readonly boardingPoints: BoardingPointsService) {}

  @Get("boarding-points")
  async listBoardingPoints(
    @CurrentUser() _user: AuthUser,
    @Query("city") cityRaw?: string,
    @Query("minLat") minLatRaw?: string,
    @Query("maxLat") maxLatRaw?: string,
    @Query("minLng") minLngRaw?: string,
    @Query("maxLng") maxLngRaw?: string,
    @Query("limit") limitRaw?: string,
  ) {
    const cityId = (cityRaw?.trim() || "karachi").toLowerCase();
    const minLat = parseCoord(minLatRaw);
    const maxLat = parseCoord(maxLatRaw);
    const minLng = parseCoord(minLngRaw);
    const maxLng = parseCoord(maxLngRaw);
    const limit = Number.parseInt(limitRaw ?? "500", 10);

    const hasBBox =
      minLat != null && maxLat != null && minLng != null && maxLng != null;
    if (hasBBox && (minLat > maxLat || minLng > maxLng)) {
      throw new BadRequestException({
        code: "INVALID_BBOX",
        message: "Invalid map bounds.",
      });
    }

    const [items, total] = await Promise.all([
      this.boardingPoints.listForCity({
        cityId,
        ...(hasBBox ? { minLat, maxLat, minLng, maxLng } : {}),
        limit: Number.isFinite(limit) ? limit : 500,
      }),
      this.boardingPoints.countForCity(cityId),
    ]);

    return { cityId, total, items };
  }

  @Get("places/search")
  async searchPlaces(
    @CurrentUser() user: AuthUser,
    @Query("q") q?: string,
    @Query("limit") limitRaw?: string,
    @Query("parts") partsRaw?: string,
  ) {
    const query = q?.trim() ?? "";
    if (query.length < 2) {
      throw new BadRequestException({
        code: "QUERY_TOO_SHORT",
        message: "Enter at least 2 characters to search.",
      });
    }

    const limit = Number.parseInt(limitRaw ?? "8", 10);
    const now = Date.now();
    const last = lastSearchAt.get(user.accountId) ?? 0;
    if (now - last < SEARCH_INTERVAL_MS) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: "Please wait a moment before searching again.",
      });
    }
    lastSearchAt.set(user.accountId, now);

    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 12) : 8;
    const numberedOnly = partsRaw === "numbered";
    const mainHits = numberedOnly ? [] : await searchPhoton(query, safeLimit);
    const numberedHits = numberedOnly ? await numberedAreaVariants(query) : [];
    const photonHits = rankAreaPlaces(
      query,
      mergePhotonResults(mainHits, numberedHits),
    ).slice(0, 16);
    if (photonHits.length) return { results: photonHits };

    const url = buildNominatimSearchUrl(query, safeLimit);
    let response: Response;
    try {
      response = await fetch(url, {
        headers: GEO_HEADERS,
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new ServiceUnavailableException({
        code: "GEOCODER_UNAVAILABLE",
        message: "Place search is temporarily unavailable.",
      });
    }

    if (!response.ok) {
      throw new ServiceUnavailableException({
        code: "GEOCODER_ERROR",
        message: "Place search failed. Try again or pick from suggestions.",
      });
    }

    const payload = (await response.json()) as NominatimSearchResult[];
    return {
      results: normalizeNominatimResults(Array.isArray(payload) ? payload : []),
    };
  }

  @Get("places/reverse")
  async reversePlace(
    @CurrentUser() user: AuthUser,
    @Query("lat") latRaw?: string,
    @Query("lng") lngRaw?: string,
  ) {
    const lat = Number.parseFloat(latRaw ?? "");
    const lng = Number.parseFloat(lngRaw ?? "");
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new BadRequestException({
        code: "INVALID_COORDS",
        message: "Valid lat and lng are required.",
      });
    }

    const now = Date.now();
    const last = lastReverseAt.get(user.accountId) ?? 0;
    if (now - last < REVERSE_INTERVAL_MS) {
      throw new BadRequestException({
        code: "RATE_LIMITED",
        message: "Please wait a moment before searching again.",
      });
    }
    lastReverseAt.set(user.accountId, now);

    const url = buildNominatimReverseUrl(lat, lng);
    let response: Response;
    try {
      response = await fetch(url, {
        headers: GEO_HEADERS,
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new ServiceUnavailableException({
        code: "GEOCODER_UNAVAILABLE",
        message: "Reverse geocoding is temporarily unavailable.",
      });
    }

    if (!response.ok) {
      throw new ServiceUnavailableException({
        code: "GEOCODER_ERROR",
        message: "Could not resolve that map point.",
      });
    }

    const payload = (await response.json()) as NominatimReverseResult;
    const result = normalizeNominatimReverse(payload, { lat, lng });
    if (!result) {
      throw new ServiceUnavailableException({
        code: "GEOCODER_EMPTY",
        message: "No address found for this point.",
      });
    }

    const mappedStreet = formatPinAddress(payload.address ?? {}, {
      name: payload.name,
      category: payload.category,
    }).hasStreet;
    if (!mappedStreet) {
      const street = await nearestNamedStreet(lat, lng);
      if (street) result.label = mergeStreetIntoLabel(result.label, street);
    }

    return { result };
  }
}

async function nearestNamedStreet(
  lat: number,
  lng: number,
): Promise<string | undefined> {
  try {
    const response = await fetch(buildPhotonReverseUrl(lat, lng), {
      headers: GEO_HEADERS,
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return undefined;
    const payload = (await response.json()) as {
      features?: Parameters<typeof streetNameNearPin>[0][];
    };
    return streetNameNearPin(payload.features?.[0], lat, lng);
  } catch {
    return undefined;
  }
}
