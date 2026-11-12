import type { Profile } from "@prisma/client";

import {
  applyOptionalCoordinatePair,
  isValidPakistanCoordinate,
} from "../common/location-patch";
import type { MatchPlace } from "./matching-engine";

export type StructuredCorridor = {
  home: MatchPlace;
  destination: MatchPlace;
  homeStructured: boolean;
  destinationStructured: boolean;
  source: "saved_route" | "profile_pins" | "profile_text";
};

type SavedRouteShape = {
  homeAddress: string;
  homeLat: number;
  homeLng: number;
  destAddress: string;
  destLat: number;
  destLng: number;
};

function placeFromCoords(
  address: string,
  lat: unknown,
  lng: unknown,
): MatchPlace | null {
  const coords = applyOptionalCoordinatePair(lat, lng);
  if (!coords || !isValidPakistanCoordinate(coords.lat, coords.lng)) return null;
  return { address: address.trim() || "Location", lat: coords.lat, lng: coords.lng };
}

/**
 * Resolve a Circler corridor for matching — coordinates first, text labels only as fallback.
 */
export function resolveRiderCorridor(
  profile: Profile,
  savedRoute?: SavedRouteShape | null,
): StructuredCorridor | null {
  if (savedRoute) {
    const home = placeFromCoords(
      savedRoute.homeAddress,
      savedRoute.homeLat,
      savedRoute.homeLng,
    );
    const destination = placeFromCoords(
      savedRoute.destAddress,
      savedRoute.destLat,
      savedRoute.destLng,
    );
    if (home && destination) {
      return {
        home,
        destination,
        homeStructured: true,
        destinationStructured: true,
        source: "saved_route",
      };
    }
  }

  const homePinned = placeFromCoords(
    profile.homeArea ?? "",
    profile.homeLat,
    profile.homeLng,
  );
  const destPinned = placeFromCoords(
    profile.workArea ?? "",
    profile.workLat,
    profile.workLng,
  );
  if (homePinned && destPinned) {
    return {
      home: homePinned,
      destination: destPinned,
      homeStructured: true,
      destinationStructured: true,
      source: "profile_pins",
    };
  }

  const homeArea = profile.homeArea?.trim();
  const workArea = profile.workArea?.trim();
  if (!homeArea || !workArea) return null;

  if (!homePinned && !destPinned) {
    return {
      home: { address: homeArea, lat: NaN, lng: NaN },
      destination: { address: workArea, lat: NaN, lng: NaN },
      homeStructured: false,
      destinationStructured: false,
      source: "profile_text",
    };
  }

  return {
    home: homePinned ?? { address: homeArea, lat: NaN, lng: NaN },
    destination: destPinned ?? { address: workArea, lat: NaN, lng: NaN },
    homeStructured: Boolean(homePinned),
    destinationStructured: Boolean(destPinned),
    source: "profile_text",
  };
}

export function isStructuredPlace(place: MatchPlace): boolean {
  return (
    Number.isFinite(place.lat) &&
    Number.isFinite(place.lng) &&
    isValidPakistanCoordinate(place.lat, place.lng)
  );
}
