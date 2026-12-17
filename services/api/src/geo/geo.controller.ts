import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Query,
  ServiceUnavailableException,
} from "@nestjs/common";

import { CurrentUser, type AuthUser } from "../common/auth.decorators";
import { assertRateLimit } from "../common/simple-rate-limit";
import { MalirGeoService } from "../malir-geo/malir-geo.service";
import { areaHitsToPlaceResults, mergeAreaAndProviderHits } from "../malir-geo/malir-geo-search";
import { insideDatasetBbox } from "../malir-geo/malir-geo-rules";
import {
  CITY_BOUNDS,
  cityNominatimViewbox,
  cityPhotonBbox,
  isWithinCity,
} from "../places/place-text";
import { BoardingPointsService } from "./boarding-points.service";
import {
  nearestKarachiCityPlace,
  searchKarachiCityPlaces,
} from "./karachi-city-search";
import {
  buildNominatimReverseUrl,
  buildNominatimSearchUrl,
  formatPinAddress,
  isCoarseSectorLabel,
  looksLikeHouseLabel,
  mergeStreetIntoLabel,
  normalizeNominatimReverse,
  normalizeNominatimResults,
  type NominatimReverseResult,
  type NominatimSearchResult,
} from "./nominatim";
import {
  buildPhotonReverseUrl,
  buildPhotonSearchUrl,
  houseNumberNearPin,
  isBroadAreaQuery,
  mergePhotonResults,
  normalizePhotonFeatures,
  pickNumberedAreaHits,
  placeNameNearPin,
  rankAreaPlaces,
  streetNameNearPin,
} from "./photon-search";

const REVERSE_INTERVAL_MS = 1000;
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

function resolveCityId(cityRaw?: string): string {
  const cityId = (cityRaw?.trim() || "karachi").toLowerCase();
  return CITY_BOUNDS[cityId] ? cityId : "karachi";
}

function clipToCity<T extends { lat: number; lng: number }>(
  cityId: string,
  hits: T[],
): T[] {
  if (!CITY_BOUNDS[cityId]) return hits;
  return hits.filter((hit) => isWithinCity(cityId, hit.lat, hit.lng));
}

async function searchPhoton(
  query: string,
  limit: number,
  opts?: { bbox?: string | null },
) {
  try {
    const response = await fetch(buildPhotonSearchUrl(query, limit, opts), {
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
async function numberedAreaVariants(
  query: string,
  opts?: { bbox?: string | null },
) {
  const wordCount = query.trim().split(/\s+/).length;
  if (!isBroadAreaQuery(query) || wordCount !== 1) return [];
  const area = query.trim().toLowerCase();
  const wanted = ["2", "4", "5", "6"];
  const [loose, ...perNumber] = await Promise.all([
    searchPhoton(`${query} no`, 4, opts),
    ...wanted.map((number) => searchPhoton(`${query} ${number}`, 2, opts)),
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
  constructor(
    private readonly boardingPoints: BoardingPointsService,
    private readonly areaGeo: MalirGeoService,
  ) {}

  /**
   * Local area hits: Malir Cantt/Askari PostGIS first, then the city-wide
   * Karachi catalogue (Korangi / Landhi / Defence / Surjani / Orangi / PECHS…).
   * Search-only — never drawn as map research dots.
   * Karachi catalogue + Malir PostGIS only when city === karachi.
   */
  private async areaHits(query: string, limit: number, cityId: string) {
    if (cityId !== "karachi") return [];
    const cityHits = searchKarachiCityPlaces(query, limit);
    if (!this.areaGeo.enabled) return cityHits;
    try {
      const malir = areaHitsToPlaceResults(await this.areaGeo.suggest(query, limit));
      if (!malir.length) return cityHits;
      if (!cityHits.length) return malir;
      return mergeAreaAndProviderHits(malir, cityHits, limit) as typeof malir;
    } catch {
      return cityHits;
    }
  }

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
    const cityId = resolveCityId(cityRaw);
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
    @Query("city") cityRaw?: string,
  ) {
    const query = q?.trim() ?? "";
    if (query.length < 2) {
      throw new BadRequestException({
        code: "QUERY_TOO_SHORT",
        message: "Enter at least 2 characters to search.",
      });
    }

    const cityId = resolveCityId(cityRaw);
    const photonBbox = cityPhotonBbox(cityId);
    const nominatimViewbox = cityNominatimViewbox(cityId);

    const limit = Number.parseInt(limitRaw ?? "8", 10);
    // Burst-friendly limit: start and destination fields can search together,
    // but a script hammering the geocoder is stopped.
    const allowed = assertRateLimit(`geo-search:${user.accountId}`, 30, 15_000);
    if (!allowed.ok) {
      throw new HttpException(
        {
          code: "RATE_LIMITED",
          message: "Please wait a moment before searching again.",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 12) : 8;
    const numberedOnly = partsRaw === "numbered";
    const [mainHits, areaHits] = await Promise.all([
      numberedOnly
        ? Promise.resolve([])
        : searchPhoton(query, safeLimit, { bbox: photonBbox }),
      numberedOnly ? Promise.resolve([]) : this.areaHits(query, safeLimit, cityId),
    ]);
    const numberedHits = numberedOnly
      ? await numberedAreaVariants(query, { bbox: photonBbox })
      : [];
    const photonHits = clipToCity(
      cityId,
      rankAreaPlaces(
        query,
        mergePhotonResults(mainHits, numberedHits),
      ).slice(0, 16),
    );
    const localHits = clipToCity(cityId, areaHits);
    // Local Malir Cantt / Askari rows first: they are street-level for that area.
    if (localHits.length) {
      return {
        results: mergeAreaAndProviderHits(localHits, photonHits, 16),
        cityId,
      };
    }
    if (photonHits.length) return { results: photonHits, cityId };

    const url = buildNominatimSearchUrl(query, safeLimit, {
      viewbox: nominatimViewbox,
    });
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
      results: clipToCity(
        cityId,
        normalizeNominatimResults(Array.isArray(payload) ? payload : []),
      ),
      cityId,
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

    // Inside Malir Cantt / Askari the local dataset names the exact road or gali.
    if (this.areaGeo.enabled && insideDatasetBbox(lat, lng)) {
      try {
        const area = await this.areaGeo.reverse(lat, lng);
        if (area.inside_dataset && area.label) {
          const where = [...area.hierarchy].reverse().find((h) => !/unassigned/i.test(h.name));
          return {
            result: {
              id: `area:${lat.toFixed(6)},${lng.toFixed(6)}`,
              label: area.label,
              lat,
              lng,
              city: "Karachi",
              ...(where ? { area: where.name } : {}),
              source: "area" as const,
              approximate: Boolean(area.approximate),
              attribution: area.attribution,
            },
          };
        }
      } catch {
        // Fall through to the public geocoder.
      }
    }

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

    const formatted = formatPinAddress(payload.address ?? {}, {
      name: payload.name,
      category: payload.category ?? payload.class,
      type: payload.type,
    });

    // Enrich pins carefully:
    // house number → stay a house; mosque/bakery/shop only when pin is on that place.
    const [photon, localPoi] = await Promise.all([
      nearestPhotonPin(lat, lng),
      Promise.resolve(nearestKarachiCityPlace(lat, lng, 45)),
    ]);

    const houseHint =
      (formatted.hasHouse
        ? heardHouseFromLabel(result.label)
        : undefined) ||
      photon.house ||
      (looksLikeHouseLabel(photon.street) ? photon.street : undefined) ||
      (looksLikeHouseLabel(photon.place) ? photon.place : undefined);

    if (houseHint) {
      result.label = mergeStreetIntoLabel(result.label, houseHint);
      return { result };
    }

    if (
      (!formatted.hasStreet || isCoarseSectorLabel(result.label)) &&
      photon.street
    ) {
      result.label = mergeStreetIntoLabel(result.label, photon.street);
      if (looksLikeHouseLabel(photon.street)) {
        return { result };
      }
    }

    const coarse = isCoarseSectorLabel(result.label);
    let landmark: string | null = null;

    // Curated POI only when the pin is on that building (tight radius already).
    if (localPoi && !looksLikeHouseLabel(localPoi.name)) {
      landmark = localPoi.name;
    } else if (
      photon.place &&
      !looksLikeHouseLabel(photon.place) &&
      (coarse || !formatted.hasPoi)
    ) {
      landmark = photon.place;
    }

    // Still only a sector? Probe OSM amenities in a small box (not half the sector).
    if (!landmark && !formatted.hasPoi && coarse) {
      landmark = (await nearbyNominatimAmenity(lat, lng)) ?? null;
    }

    if (landmark && (!formatted.hasPoi || coarse)) {
      result.label = mergeStreetIntoLabel(result.label, landmark);
      if (localPoi && landmark === localPoi.name) {
        result.area = `${localPoi.category === "MOSQUE" ? "Mosque" : localPoi.category === "BAKERY" ? "Bakery" : localPoi.category === "RESTAURANT" ? "Hotel / Restaurant" : localPoi.category === "SHOP" ? "Shop" : "Place"} · ${localPoi.area}`;
      }
    }

    return { result };
  }
}

function heardHouseFromLabel(label: string): string | undefined {
  const first = label.split(",")[0]?.trim();
  return looksLikeHouseLabel(first) ? first : undefined;
}

async function nearbyNominatimAmenity(
  lat: number,
  lng: number,
): Promise<string | undefined> {
  const pad = 0.00045; // ~50m
  const viewbox = `${lng - pad},${lat + pad},${lng + pad},${lat - pad}`;
  for (const q of ["masjid", "mosque", "bakery", "hotel", "restaurant", "shop"]) {
    try {
      const params = new URLSearchParams({
        q,
        format: "json",
        addressdetails: "1",
        limit: "5",
        countrycodes: "pk",
        bounded: "1",
        viewbox,
      });
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        { headers: GEO_HEADERS, signal: AbortSignal.timeout(3500) },
      );
      if (!response.ok) continue;
      const rows = (await response.json()) as NominatimSearchResult[];
      if (!Array.isArray(rows) || !rows.length) continue;
      let best: { name: string; meters: number } | null = null;
      for (const row of rows) {
        const name = (row.name || row.address?.amenity || "").trim();
        if (
          !name ||
          /^(mosque|masjid|school|hospital|hotel|bakery|shop|restaurant)$/i.test(
            name,
          )
        ) {
          continue;
        }
        const rLat = Number.parseFloat(row.lat);
        const rLng = Number.parseFloat(row.lon);
        if (!Number.isFinite(rLat) || !Number.isFinite(rLng)) continue;
        const meters = approxMeters(lat, lng, rLat, rLng);
        if (meters > 45) continue;
        if (!best || meters < best.meters) best = { name, meters };
      }
      if (best) return best.name;
    } catch {
      // try next query
    }
  }
  return undefined;
}

function approxMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function nearestPhotonPin(
  lat: number,
  lng: number,
): Promise<{ street?: string; place?: string; house?: string }> {
  try {
    const response = await fetch(buildPhotonReverseUrl(lat, lng), {
      headers: GEO_HEADERS,
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return {};
    const payload = (await response.json()) as {
      features?: Parameters<typeof streetNameNearPin>[0][];
    };
    const feature = payload.features?.[0];
    return {
      street: streetNameNearPin(feature, lat, lng),
      place: placeNameNearPin(feature, lat, lng),
      house: houseNumberNearPin(feature, lat, lng),
    };
  } catch {
    return {};
  }
}
