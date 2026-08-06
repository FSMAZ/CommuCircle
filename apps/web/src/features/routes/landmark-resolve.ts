import {
  getCity,
  getCityArea,
  searchCityAreas,
  type CityId,
} from "@/features/onboarding/pakistan-geo";
import type { PlacePoint } from "@/features/routes/types";

function normalize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Stable micro-offset so “Gate 6” ≠ “Gate 1” but stays near the area. */
function landmarkOffset(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const n = Math.abs(h);
  // ~±350 m around the area center
  return {
    lat: ((n % 1000) / 1000 - 0.5) * 0.0065,
    lng: (((n / 1000) % 1000) / 1000 - 0.5) * 0.0065,
  };
}

/**
 * Known Karachi corridor pins (approx). Used when the user types a familiar
 * landmark inside a selected area — feeds exact training stops over time.
 */
const LOCAL_LANDMARKS: Array<{
  city: string;
  areaHints: string[];
  match: string[];
  label: string;
  lat: number;
  lng: number;
}> = [
  {
    city: "karachi",
    areaHints: ["malir cantt", "malir"],
    match: ["gate 6", "gate6", "check post 6", "cp 6"],
    label: "Gate 6",
    lat: 24.9438,
    lng: 67.2065,
  },
  {
    city: "karachi",
    areaHints: ["malir cantt", "malir"],
    match: ["gate 5", "gate5"],
    label: "Gate 5",
    lat: 24.9412,
    lng: 67.2018,
  },
  {
    city: "karachi",
    areaHints: ["malir cantt", "malir"],
    match: ["gate 4", "gate4"],
    label: "Gate 4",
    lat: 24.9385,
    lng: 67.1982,
  },
  {
    city: "karachi",
    areaHints: ["jail chowrangi", "jail chowrangi", "surjani"],
    match: ["chase up", "chaseup", "chase-up"],
    label: "Chase Up",
    lat: 25.0036,
    lng: 67.0648,
  },
  {
    city: "karachi",
    areaHints: ["jail chowrangi", "north karachi", "surjani"],
    match: ["security company", "security companies", "askari"],
    label: "Security company",
    lat: 25.0051,
    lng: 67.0662,
  },
  {
    city: "karachi",
    areaHints: ["gulshan", "gulshan e iqbal"],
    match: ["disco bakery", "nipa", "millennium"],
    label: "NIPA / Millennium",
    lat: 24.9215,
    lng: 67.0872,
  },
  {
    city: "karachi",
    areaHints: ["clifton", "dha"],
    match: ["sea view", "seaview", "dolmen"],
    label: "Sea View",
    lat: 24.8015,
    lng: 67.0302,
  },
];

export type LandmarkResolveInput = {
  cityId: CityId;
  areaId: string;
  landmark: string;
};

/**
 * Build an exact PlacePoint from catalog area + typed landmark.
 * Prefer known local pins, else snap to a matching city area, else
 * micro-offset the selected area so each landmark is unique for matching.
 */
export function resolveExactPlace(input: LandmarkResolveInput): PlacePoint | null {
  const city = getCity(input.cityId);
  const area = getCityArea(input.cityId, input.areaId);
  if (!city || !area) return null;

  const landmark = input.landmark.trim();
  if (!landmark) {
    return {
      address: `${area.name}, ${city.name}`,
      lat: area.lat,
      lng: area.lng,
      placeId: null,
      radiusMeters: 220,
      arrivalTime: null,
    };
  }

  const q = normalize(landmark);
  const cityKey = normalize(city.name);

  for (const pin of LOCAL_LANDMARKS) {
    if (!cityKey.includes(pin.city) && pin.city !== cityKey) continue;
    const areaOk =
      !pin.areaHints.length ||
      pin.areaHints.some(
        (h) =>
          normalize(area.name).includes(h) || h.includes(normalize(area.name)),
      );
    if (!areaOk) continue;
    if (pin.match.some((m) => q.includes(m) || m.includes(q))) {
      return {
        address: `${pin.label}, ${area.name}, ${city.name}`,
        lat: pin.lat,
        lng: pin.lng,
        placeId: `local:${normalize(pin.label)}`,
        radiusMeters: 180,
        arrivalTime: null,
      };
    }
  }

  // Landmark might be another nearby area name in the same city.
  const hits = searchCityAreas(input.cityId, landmark, 8);
  const strong = hits.find(
    (a) =>
      normalize(a.name) === q ||
      a.aliases.some((al) => normalize(al) === q) ||
      normalize(a.name).includes(q),
  );
  if (strong && strong.id !== area.id) {
    return {
      address: `${landmark}, ${strong.name}, ${city.name}`,
      lat: strong.lat,
      lng: strong.lng,
      placeId: null,
      radiusMeters: 200,
      arrivalTime: null,
    };
  }

  const offset = landmarkOffset(`${city.id}:${area.id}:${q}`);
  return {
    address: `${landmark}, ${area.name}, ${city.name}`,
    lat: area.lat + offset.lat,
    lng: area.lng + offset.lng,
    placeId: null,
    radiusMeters: 180,
    arrivalTime: null,
  };
}
