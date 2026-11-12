"""Curated Pakistan place fallback when PostGIS is empty / offline."""

from __future__ import annotations

PLACES: list[dict] = [
    # Karachi
    {"id": "khi-malir", "label": "Malir", "subtitle": "Karachi", "lat": 24.8934, "lng": 67.2116},
    {"id": "khi-malir-cantt", "label": "Malir Cantt", "subtitle": "Karachi", "lat": 24.9185, "lng": 67.1880},
    {"id": "khi-malir-halt", "label": "Malir Halt", "subtitle": "Karachi", "lat": 24.8825, "lng": 67.1795},
    {"id": "khi-clifton", "label": "Clifton", "subtitle": "Karachi", "lat": 24.8125, "lng": 67.0225},
    {"id": "khi-dha5", "label": "DHA Phase 5", "subtitle": "Karachi", "lat": 24.8055, "lng": 67.0682},
    {"id": "khi-dha6", "label": "DHA Phase 6", "subtitle": "Karachi", "lat": 24.7930, "lng": 67.0620},
    {"id": "khi-dha8", "label": "DHA Phase 8", "subtitle": "Karachi", "lat": 24.7850, "lng": 67.0685},
    {"id": "khi-gulshan", "label": "Gulshan-e-Iqbal", "subtitle": "Karachi", "lat": 24.9180, "lng": 67.0970},
    {"id": "khi-gulistan", "label": "Gulistan-e-Jauhar", "subtitle": "Karachi", "lat": 24.9205, "lng": 67.1350},
    {"id": "khi-north", "label": "North Nazimabad", "subtitle": "Karachi", "lat": 24.9380, "lng": 67.0420},
    {"id": "khi-nazimabad", "label": "Nazimabad", "subtitle": "Karachi", "lat": 24.9150, "lng": 67.0300},
    {"id": "khi-saddar", "label": "Saddar", "subtitle": "Karachi", "lat": 24.8615, "lng": 67.0099},
    {"id": "khi-tariq", "label": "Tariq Road", "subtitle": "Karachi", "lat": 24.8720, "lng": 67.0590},
    {"id": "khi-bahadurabad", "label": "Bahadurabad", "subtitle": "Karachi", "lat": 24.8820, "lng": 67.0650},
    {"id": "khi-pechs", "label": "PECHS", "subtitle": "Karachi", "lat": 24.8725, "lng": 67.0555},
    {"id": "khi-korangi", "label": "Korangi", "subtitle": "Karachi", "lat": 24.8450, "lng": 67.1450},
    {"id": "khi-landhi", "label": "Landhi", "subtitle": "Karachi", "lat": 24.8455, "lng": 67.1900},
    {"id": "khi-shahfaisal", "label": "Shah Faisal Colony", "subtitle": "Karachi", "lat": 24.8850, "lng": 67.1550},
    {"id": "khi-airport", "label": "Jinnah International Airport", "subtitle": "Karachi", "lat": 24.9060, "lng": 67.1608},
    {"id": "khi-bahria", "label": "Bahria Town Karachi", "subtitle": "Karachi", "lat": 25.0150, "lng": 67.3100},
    {"id": "khi-defence", "label": "Defence", "subtitle": "Karachi", "lat": 24.8150, "lng": 67.0550},
    {"id": "khi-sea-view", "label": "Sea View", "subtitle": "Karachi", "lat": 24.8050, "lng": 67.0300},
    {"id": "khi-ii-chundrigar", "label": "I.I. Chundrigar Road", "subtitle": "Karachi", "lat": 24.8480, "lng": 67.0040},
    {"id": "khi-university", "label": "University of Karachi", "subtitle": "Karachi", "lat": 24.9400, "lng": 67.1200},
    {"id": "khi-jail-chowrangi", "label": "Jail Chowrangi", "subtitle": "Karachi", "lat": 24.9050, "lng": 67.0750},
    {"id": "khi-nagan", "label": "Nagan Chowrangi", "subtitle": "Karachi", "lat": 24.9650, "lng": 67.0650},
    {"id": "khi-safoora", "label": "Safoora Chowrangi", "subtitle": "Karachi", "lat": 24.9250, "lng": 67.1400},
    {"id": "khi-fb-area", "label": "F.B. Area", "subtitle": "Karachi", "lat": 24.9250, "lng": 67.0800},
    {"id": "khi-garden", "label": "Garden East", "subtitle": "Karachi", "lat": 24.8750, "lng": 67.0250},
    {"id": "khi-lyari", "label": "Lyari", "subtitle": "Karachi", "lat": 24.8680, "lng": 66.9950},
    {"id": "khi-kemari", "label": "Kemari", "subtitle": "Karachi", "lat": 24.8200, "lng": 66.9750},
    # Lahore
    {"id": "lhr-gulberg", "label": "Gulberg", "subtitle": "Lahore", "lat": 31.5100, "lng": 74.3450},
    {"id": "lhr-dha", "label": "DHA Lahore", "subtitle": "Lahore", "lat": 31.4697, "lng": 74.4111},
    {"id": "lhr-johar", "label": "Johar Town", "subtitle": "Lahore", "lat": 31.4692, "lng": 74.2728},
    {"id": "lhr-model", "label": "Model Town", "subtitle": "Lahore", "lat": 31.4830, "lng": 74.3160},
    {"id": "lhr-airport", "label": "Allama Iqbal International Airport", "subtitle": "Lahore", "lat": 31.5216, "lng": 74.4036},
    # Islamabad / RWP
    {"id": "isb-f7", "label": "F-7 Markaz", "subtitle": "Islamabad", "lat": 33.7215, "lng": 73.0570},
    {"id": "isb-blue", "label": "Blue Area", "subtitle": "Islamabad", "lat": 33.7180, "lng": 73.0710},
    {"id": "isb-g11", "label": "G-11", "subtitle": "Islamabad", "lat": 33.6690, "lng": 72.9990},
    {"id": "rwp-saddar", "label": "Saddar Rawalpindi", "subtitle": "Rawalpindi", "lat": 33.5970, "lng": 73.0479},
]


def search_fallback(q: str, limit: int = 8) -> list[dict]:
    needle = q.strip().lower()
    if not needle:
        return []
    scored: list[tuple[int, dict]] = []
    for p in PLACES:
        hay = f"{p['label']} {p.get('subtitle', '')}".lower()
        if needle in hay:
            score = 0 if hay.startswith(needle) or p["label"].lower().startswith(needle) else 1
            scored.append((score, p))
    scored.sort(key=lambda x: (x[0], x[1]["label"]))
    return [p for _, p in scored[:limit]]


def reverse_fallback(lat: float, lng: float, max_m: float = 90) -> dict:
    """
    Exact area label only when the pin is on/very near a curated place.
    Never prefixes with "Near …" — coarse area guesses are not used.
    """
    from .geo import haversine_m

    best: dict | None = None
    best_d = float("inf")
    for p in PLACES:
        d = haversine_m(lat, lng, float(p["lat"]), float(p["lng"]))
        if d < best_d:
            best_d = d
            best = p

    if best and best_d <= max_m:
        return {
            "label": best["label"],
            "subtitle": best.get("subtitle") or "Pakistan",
            "lat": lat,
            "lng": lng,
            "distanceMeters": round(best_d, 1),
            "matchedPlace": best["label"],
            "provider": "curated",
        }

    return {
        "label": "Selected location",
        "subtitle": "Dropped pin",
        "lat": lat,
        "lng": lng,
        "distanceMeters": round(best_d, 1) if best else None,
        "matchedPlace": None,
        "provider": "curated-far",
    }
