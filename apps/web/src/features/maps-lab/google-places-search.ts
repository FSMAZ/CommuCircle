import type { SearchHit } from "./types";

const KARACHI_BIAS = {
  west: 66.9,
  south: 24.75,
  east: 67.4,
  north: 25.2,
};

export type PlacesSearchMeta = {
  ok: boolean;
  reason?: "no_maps" | "billing" | "api" | "empty" | "unknown";
  message?: string;
};

let sessionToken: google.maps.places.AutocompleteSessionToken | null = null;

async function placesLibrary(): Promise<google.maps.PlacesLibrary | null> {
  if (typeof window === "undefined" || !window.google?.maps) return null;
  try {
    return (await google.maps.importLibrary(
      "places",
    )) as google.maps.PlacesLibrary;
  } catch (err) {
    console.warn("[maps-lab] importLibrary(places) failed", err);
    return null;
  }
}

function getSessionToken(places: google.maps.PlacesLibrary) {
  if (!sessionToken) {
    sessionToken = new places.AutocompleteSessionToken();
  }
  return sessionToken;
}

export function resetPlacesSession() {
  sessionToken = null;
}

/**
 * Places API (New) — AutocompleteSuggestion (not legacy AutocompleteService).
 * Requires: Places API (New) enabled + billing account on the GCP project.
 */
export async function searchGooglePlaces(
  q: string,
  limit = 8,
): Promise<SearchHit[]> {
  const { hits } = await searchGooglePlacesWithMeta(q, limit);
  return hits;
}

export async function searchGooglePlacesWithMeta(
  q: string,
  limit = 8,
): Promise<{ hits: SearchHit[]; meta: PlacesSearchMeta }> {
  const needle = q.trim();
  if (!needle) return { hits: [], meta: { ok: true, reason: "empty" } };

  const places = await placesLibrary();
  if (!places?.AutocompleteSuggestion) {
    return {
      hits: [],
      meta: {
        ok: false,
        reason: "no_maps",
        message: "Google Places library load nahi hui.",
      },
    };
  }

  try {
    const { suggestions } =
      await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: needle,
        includedRegionCodes: ["pk"],
        locationBias: KARACHI_BIAS,
        language: "en",
        region: "pk",
        sessionToken: getSessionToken(places),
      });

    if (!suggestions?.length) {
      return { hits: [], meta: { ok: true, reason: "empty" } };
    }

    const slice = suggestions.slice(0, limit);
    const hits: SearchHit[] = [];

    for (const suggestion of slice) {
      const prediction = suggestion.placePrediction;
      if (!prediction) continue;

      try {
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ["id", "displayName", "formattedAddress", "location"],
        });

        const loc = place.location;
        if (!loc) continue;

        const lat = typeof loc.lat === "function" ? loc.lat() : Number(loc.lat);
        const lng = typeof loc.lng === "function" ? loc.lng() : Number(loc.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const label =
          place.displayName ||
          prediction.mainText?.toString() ||
          prediction.text?.toString() ||
          needle;

        hits.push({
          id: place.id || `place-${lat},${lng}`,
          label,
          subtitle:
            place.formattedAddress ||
            prediction.secondaryText?.toString() ||
            "Pakistan",
          lat,
          lng,
          kind: "google",
          placeId: place.id ?? undefined,
        });
      } catch (err) {
        console.warn("[maps-lab] place.fetchFields failed", err);
      }
    }

    // Selection ends the autocomplete session for billing
    if (hits.length) {
      // keep token until user picks; reset on apply via resetPlacesSession()
    }

    return {
      hits,
      meta: hits.length
        ? { ok: true }
        : {
            ok: false,
            reason: "api",
            message:
              "Places API (New) enable karo + billing link karo (free $200 credit).",
          },
    };
  } catch (err) {
    const text = err instanceof Error ? err.message : String(err);
    console.warn("[maps-lab] AutocompleteSuggestion error", err);
    const billing =
      /billing|REQUEST_DENIED|ApiNotActivated|PERMISSION_DENIED|LegacyApiNotActivated/i.test(
        text,
      );
    return {
      hits: [],
      meta: {
        ok: false,
        reason: billing ? "billing" : "unknown",
        message: billing
          ? "Google Cloud pe Billing enable karo (free tier bhi billing maangta hai) aur Places API (New) on karo."
          : text,
      },
    };
  }
}

/** Reverse geocode via Places is limited; use Geocoder only if billing allows. */
export async function reverseGeocodeGoogle(
  lat: number,
  lng: number,
): Promise<SearchHit | null> {
  if (!window.google?.maps?.Geocoder) return null;
  const geocoder = new google.maps.Geocoder();
  return new Promise((resolve) => {
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status !== "OK" || !results?.[0]) {
        resolve(null);
        return;
      }
      const r = results[0];
      const name =
        r.address_components?.find((c) => c.types.includes("premise"))
          ?.long_name ||
        r.address_components?.find((c) => c.types.includes("route"))
          ?.long_name ||
        r.formatted_address.split(",")[0] ||
        "Selected location";
      resolve({
        id: r.place_id || `geo-${lat},${lng}`,
        label: name,
        subtitle: r.formatted_address,
        lat,
        lng,
        kind: "google",
        placeId: r.place_id,
      });
    });
  });
}
