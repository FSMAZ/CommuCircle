/**
 * Google Map Tiles API (2D) — same detail level as Google Maps web.
 * Requires Map Tiles API enabled on the Google Cloud key.
 * Falls back to null when unavailable so OpenFreeMap/Esri can take over.
 */

export type GoogleMapType = "roadmap" | "satellite";

type SessionCache = {
  session: string;
  tileUrl: string;
  expiryMs: number;
};

const cache = new Map<GoogleMapType, SessionCache>();

function apiKey() {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";
}

export async function getGoogleTileUrl(
  mapType: GoogleMapType,
): Promise<string | null> {
  const key = apiKey();
  if (!key) return null;

  const hit = cache.get(mapType);
  // Refresh 2 minutes before expiry
  if (hit && hit.expiryMs > Date.now() + 120_000) {
    return hit.tileUrl;
  }

  try {
    const res = await fetch(
      `https://tile.googleapis.com/v1/createSession?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mapType,
          language: "en-US",
          region: "PK",
          overlay: false,
          scale: "scaleFactor1x",
          highDpi: false,
        }),
      },
    );
    if (!res.ok) {
      console.warn(
        `[maps-lab] Google Map Tiles ${mapType} unavailable:`,
        res.status,
      );
      return null;
    }
    const data = (await res.json()) as {
      session?: string;
      expiry?: string | number;
    };
    if (!data.session) return null;

    const expiryMs =
      typeof data.expiry === "number"
        ? data.expiry * (data.expiry < 1e12 ? 1000 : 1)
        : Date.parse(String(data.expiry)) || Date.now() + 3_600_000;

    const tileUrl = `https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${encodeURIComponent(data.session)}&key=${encodeURIComponent(key)}`;
    cache.set(mapType, { session: data.session, tileUrl, expiryMs });
    return tileUrl;
  } catch (err) {
    console.warn("[maps-lab] Google Map Tiles session failed", err);
    return null;
  }
}

export function isGoogleTilesEnabled(): boolean {
  if (!apiKey()) return false;
  const flag = process.env.NEXT_PUBLIC_GOOGLE_MAP_TILES?.trim().toLowerCase();
  if (flag === "false" || flag === "0") return false;
  return flag === "true" || flag === "1";
}

export async function warmGoogleTileSessions(): Promise<{
  roadmap: string | null;
  satellite: string | null;
}> {
  if (!isGoogleTilesEnabled()) {
    return { roadmap: null, satellite: null };
  }
  const [roadmap, satellite] = await Promise.all([
    getGoogleTileUrl("roadmap"),
    getGoogleTileUrl("satellite"),
  ]);
  return { roadmap, satellite };
}
