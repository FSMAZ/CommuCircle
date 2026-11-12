import { apiRequest } from "@/services/api/client";

import { mergeCorridorIntoCatalog } from "@/features/geo/corridor-boarding";



import staticKarachiPoints from "./data/karachi-boarding-points.json";



export type BoardingPoint = {

  id: string;

  cityId: string;

  name: string;

  lat: number;

  lng: number;

  district: string | null;

  precise: boolean;

  corridorId?: string | null;

  sequence?: number | null;

};



export type BoardingPointsResponse = {

  cityId: string;

  total: number;

  items: BoardingPoint[];

};



/** Full Karachi catalog — bundled 1000+ stops + corridor sequence. */

export function loadKarachiBoardingCatalog(): Map<string, BoardingPoint> {

  return mergeCorridorIntoCatalog(staticKarachiPoints as BoardingPoint[]);

}



export async function fetchBoardingPoints(input: {

  cityId?: string;

  minLat?: number;

  maxLat?: number;

  minLng?: number;

  maxLng?: number;

  limit?: number;

}) {

  const cityId = input.cityId ?? "karachi";

  const limit = input.limit ?? 1500;



  const merged =
    cityId === "karachi"
      ? loadKarachiBoardingCatalog()
      : new Map<string, BoardingPoint>();

  let apiItems: BoardingPoint[] = [];



  try {

    const params = new URLSearchParams();

    params.set("city", cityId);

    if (input.minLat != null) params.set("minLat", String(input.minLat));

    if (input.maxLat != null) params.set("maxLat", String(input.maxLat));

    if (input.minLng != null) params.set("minLng", String(input.minLng));

    if (input.maxLng != null) params.set("maxLng", String(input.maxLng));

    params.set("limit", String(limit));

    const res = await apiRequest<BoardingPointsResponse>(

      `/v1/geo/boarding-points?${params.toString()}`,

    );

    apiItems = res.items;

    for (const p of apiItems) merged.set(p.id, p);

  } catch {

    /* bundled catalog is the source of truth locally */

  }



  const all = [...merged.values()];

  let items = all;

  if (

    input.minLat != null &&

    input.maxLat != null &&

    input.minLng != null &&

    input.maxLng != null

  ) {

    items = all.filter(

      (p) =>

        p.lat >= input.minLat! &&

        p.lat <= input.maxLat! &&

        p.lng >= input.minLng! &&

        p.lng <= input.maxLng!,

    );

  }



  return {

    cityId,

    total: all.length,

    items: items.slice(0, limit),

    catalog: merged,

  };

}


