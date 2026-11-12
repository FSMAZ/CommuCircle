from __future__ import annotations

import logging

import httpx
import psycopg

from .config import settings
from .places import reverse_fallback, search_fallback

log = logging.getLogger("maps-api.db")


def search_places(q: str, limit: int = 8) -> list[dict]:
    needle = q.strip()
    if not needle:
        return []

    try:
        with psycopg.connect(settings.database_url, connect_timeout=2) as conn:
            with conn.cursor() as cur:
                # Works after osm2pgsql import (planet_osm_point) or our places table.
                cur.execute(
                    """
                    SELECT
                      COALESCE(osm_id::text, name) AS id,
                      name AS label,
                      COALESCE(place, 'Pakistan') AS subtitle,
                      ST_Y(ST_Transform(way, 4326)) AS lat,
                      ST_X(ST_Transform(way, 4326)) AS lng
                    FROM planet_osm_point
                    WHERE name ILIKE %s
                      AND name IS NOT NULL
                    ORDER BY
                      CASE WHEN name ILIKE %s THEN 0 ELSE 1 END,
                      name
                    LIMIT %s
                    """,
                    (f"%{needle}%", f"{needle}%", limit),
                )
                rows = cur.fetchall()
                if rows:
                    return [
                        {
                            "id": str(r[0]),
                            "label": r[1],
                            "subtitle": r[2],
                            "lat": float(r[3]),
                            "lng": float(r[4]),
                        }
                        for r in rows
                        if r[1]
                    ]
    except Exception as exc:
        log.debug("PostGIS search unavailable: %s", exc)

    return search_fallback(needle, limit)


def _reverse_result(
    label: str,
    *,
    lat: float,
    lng: float,
    subtitle: str | None = None,
    distance_m: float | None = None,
    matched: str | None = None,
    provider: str,
) -> dict:
    return {
        "label": label,
        "subtitle": subtitle or "Pakistan",
        "lat": lat,
        "lng": lng,
        "distanceMeters": round(distance_m, 1) if distance_m is not None else None,
        "matchedPlace": matched or label,
        "provider": provider,
    }


def _postgis_nearest_named(
    lat: float,
    lng: float,
    *,
    radius_m: float,
    pois_only: bool,
) -> dict | None:
    """Exact OSM feature name at/near pin — never 'Near …'."""
    poi_filter = ""
    if pois_only:
        # Mosques, shops, schools, hospitals, bus stops, landmarks, etc.
        poi_filter = """
          AND (
            amenity IS NOT NULL
            OR shop IS NOT NULL
            OR tourism IS NOT NULL
            OR leisure IS NOT NULL
            OR historic IS NOT NULL
            OR railway IS NOT NULL
            OR highway IN ('bus_stop', 'platform')
            OR office IS NOT NULL
            OR building IS NOT NULL
          )
        """
    try:
        with psycopg.connect(settings.database_url, connect_timeout=2) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    SELECT
                      name AS label,
                      COALESCE(
                        NULLIF(amenity, ''),
                        NULLIF(shop, ''),
                        NULLIF(tourism, ''),
                        NULLIF(place, ''),
                        'Pakistan'
                      ) AS subtitle,
                      ST_Distance(
                        ST_Transform(way, 4326)::geography,
                        ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography
                      ) AS dist_m
                    FROM planet_osm_point
                    WHERE name IS NOT NULL
                      AND ST_DWithin(
                        ST_Transform(way, 4326)::geography,
                        ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography,
                        %s
                      )
                      {poi_filter}
                    ORDER BY dist_m ASC
                    LIMIT 1
                    """,
                    (lng, lat, lng, lat, radius_m),
                )
                row = cur.fetchone()
                if row and row[0]:
                    return _reverse_result(
                        str(row[0]),
                        lat=lat,
                        lng=lng,
                        subtitle=str(row[1]) if row[1] else "Pakistan",
                        distance_m=float(row[2]),
                        matched=str(row[0]),
                        provider="postgis-poi" if pois_only else "postgis",
                    )
    except Exception as exc:
        log.debug("PostGIS reverse unavailable: %s", exc)
    return None


def _overpass_nearest_poi(lat: float, lng: float, radius_m: float = 90) -> dict | None:
    """
    Exact nearby named amenity/shop (masjid, school, …) via Overpass.
    Pin coordinates stay exact; only the label comes from the feature.
    """
    from .geo import haversine_m

    query = f"""
    [out:json][timeout:5];
    (
      node(around:{int(radius_m)},{lat},{lng})[name][amenity];
      way(around:{int(radius_m)},{lat},{lng})[name][amenity];
      node(around:{int(radius_m)},{lat},{lng})[name][shop];
      way(around:{int(radius_m)},{lat},{lng})[name][shop];
      node(around:{int(radius_m)},{lat},{lng})[name][tourism];
      node(around:{int(radius_m)},{lat},{lng})[name][leisure];
      node(around:{int(radius_m)},{lat},{lng})[name][historic];
      node(around:{int(radius_m)},{lat},{lng})[name][highway=bus_stop];
    );
    out center tags 12;
    """
    try:
        with httpx.Client(timeout=6.0) as client:
            res = client.post(
                "https://overpass-api.de/api/interpreter",
                content=query.encode("utf-8"),
                headers={
                    "Content-Type": "text/plain;charset=UTF-8",
                    "User-Agent": "CommuCircleMapsLab/1.0",
                },
            )
            if res.status_code != 200:
                return None
            elements = (res.json() or {}).get("elements") or []
    except Exception as exc:
        log.debug("Overpass reverse unavailable: %s", exc)
        return None

    best: dict | None = None
    best_d = float("inf")
    for el in elements:
        tags = el.get("tags") or {}
        name = tags.get("name:en") or tags.get("name")
        if not name:
            continue
        if "lat" in el and "lon" in el:
            elat, elng = float(el["lat"]), float(el["lon"])
        else:
            center = el.get("center") or {}
            if "lat" not in center or "lon" not in center:
                continue
            elat, elng = float(center["lat"]), float(center["lon"])
        d = haversine_m(lat, lng, elat, elng)
        if d < best_d:
            best_d = d
            kind = (
                tags.get("amenity")
                or tags.get("shop")
                or tags.get("tourism")
                or tags.get("leisure")
                or tags.get("historic")
                or tags.get("highway")
                or "landmark"
            )
            best = _reverse_result(
                str(name),
                lat=lat,
                lng=lng,
                subtitle=str(kind).replace("_", " "),
                distance_m=d,
                matched=str(name),
                provider="overpass",
            )
    return best


def _nominatim_reverse(lat: float, lng: float, zoom: int = 18) -> dict | None:
    """
    Building / POI level reverse (zoom 18).
    Prefer feature name (masjid, shop, …) over coarse suburb.
    """
    try:
        with httpx.Client(timeout=4.0) as client:
            res = client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={
                    "lat": lat,
                    "lon": lng,
                    "format": "jsonv2",
                    "zoom": zoom,
                    "addressdetails": 1,
                    "namedetails": 1,
                    "extratags": 1,
                    "accept-language": "en",
                },
                headers={
                    "User-Agent": "CommuCircleMapsLab/1.0",
                    "Accept-Language": "en",
                },
            )
            if res.status_code != 200:
                return None
            data = res.json()
            addr = data.get("address") or {}
            named = data.get("namedetails") or {}
            extras = data.get("extratags") or {}

            # Exact feature first: mosque / shop / building name
            name = (
                named.get("name:en")
                or named.get("name")
                or data.get("name")
                or extras.get("name:en")
                or addr.get("amenity")
                or addr.get("building")
                or addr.get("shop")
                or addr.get("tourism")
                or addr.get("leisure")
                or addr.get("highway")
                or addr.get("railway")
            )

            # Street address if no POI name (still exact-ish, not "Near Area")
            if not name:
                road = addr.get("road") or addr.get("pedestrian")
                house = addr.get("house_number")
                if road and house:
                    name = f"{road} {house}"
                elif road:
                    name = road

            # Last: neighbourhood only if nothing better (still no "Near")
            if not name:
                name = (
                    addr.get("neighbourhood")
                    or addr.get("suburb")
                    or addr.get("city_district")
                    or data.get("display_name", "").split(",")[0]
                )

            if not name:
                return None

            city = (
                addr.get("suburb")
                or addr.get("city")
                or addr.get("town")
                or addr.get("state")
                or "Pakistan"
            )
            return _reverse_result(
                str(name),
                lat=lat,
                lng=lng,
                subtitle=str(city),
                distance_m=0,
                matched=str(name),
                provider="nominatim",
            )
    except Exception as exc:
        log.debug("Nominatim reverse unavailable: %s", exc)
    return None


def reverse_geocode(lat: float, lng: float) -> dict:
    """
    Human-readable name for an exact pin.
    Coordinates are never snapped. Labels are the feature at that spot
    (masjid, shop, road) — not "Near <area>".
    """
    # 1) Local PostGIS POI within ~120m (masjid, school, shop, …)
    poi = _postgis_nearest_named(lat, lng, radius_m=120, pois_only=True)
    if poi:
        return poi

    # 2) Overpass nearby named amenity (exact masjid / shop name)
    overpass = _overpass_nearest_poi(lat, lng, radius_m=90)
    if overpass:
        return overpass

    # 3) Nominatim building/POI level
    named = _nominatim_reverse(lat, lng, zoom=18)
    if named and named["label"] != "Selected location":
        return named

    # 4) Any named OSM point extremely close
    close = _postgis_nearest_named(lat, lng, radius_m=60, pois_only=False)
    if close:
        return close

    # 5) Curated area only if pin is basically on that place (~90m)
    curated = reverse_fallback(lat, lng, max_m=90)
    if curated.get("provider") == "curated":
        return curated

    # 6) Coarser Nominatim (road / neighbourhood — still never "Near …")
    coarse = _nominatim_reverse(lat, lng, zoom=16)
    if coarse:
        return coarse

    return curated
