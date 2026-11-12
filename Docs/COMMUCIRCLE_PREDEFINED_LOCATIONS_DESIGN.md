# CommuCircle — Predefined Locations Catalogue (Design)

**Status**: **Implemented in M3 (2026-11-10)** — see §7 for what was actually built and how it differs from the original proposal in §2–5. Not deployed.
**Scope**: Karachi first, with a schema ready for other cities.

---

## 1. Why this is needed (current state, verified in code)

The app already has a "location catalogue", but its coordinates are mostly **not real**:

| Source | What it does | Problem |
|---|---|---|
| `apps/web/src/features/onboarding/data/pakistan-locations.json` (byte-identical copy at `services/api/src/geo/pakistan-locations.json`) | 201 province/city rows; Karachi has **373 area names**, Lahore 543 | **Names only, no coordinates** |
| `apps/web/src/features/onboarding/pakistan-geo-legacy.ts` | **46** hand-typed Karachi area points ("approx", source undocumented) | Unknown accuracy |
| `pakistan-geo.ts › buildCatalog()` | Area coordinates are taken from a legacy point when the name fuzzily matches (substring either way), **otherwise `hashOffset()`** places the area at a deterministic pseudo-random spot up to ±0.014° (≈ ±1.5 km) from the city centre | For Karachi, **214 of 373 areas (57%) have synthetic coordinates**. The other 159 borrow one of only 46 legacy points, so many distinct areas share one coordinate. Cities without legacy data get a jittered *province* centre. |
| `features/routes/landmark-resolve.ts › resolveExactPlace()` | 7 hard-coded Karachi pins (Gate 4/5/6, Chase Up, …). Any other typed landmark gets **`landmarkOffset()`**, a hash-based ±~350 m fake offset from the area point | Typed text becomes a **fabricated exact coordinate** that is saved to `RouteStop.lat/lng` |
| `CommunityArea` table (`services/api/src/community/community-areas.service.ts › feedFromRoute`) | Every saved route upserts its address parts as areas, **overwriting lat/lng on every use** | Fake coordinates spread into a shared table, and coordinates drift with each upsert |

Consequence: matching (`discovery/matching-engine.ts`, which uses haversine distances to stops) and fare estimates (`lib/commute-pricing.ts`, haversine × road factor) are computed against points that may be up to a few km from reality.

**This catalogue replaces guesswork with verified points.** It is the single most important fix in the map plan.

---

## 2. Data model (proposed Prisma)

```prisma
enum PlaceCategory {
  university
  college_school
  hospital
  shopping_mall
  market
  business_district
  office_tower
  residential_area
  housing_society_gate
  airport
  railway_station
  bus_terminal
  landmark
  chowrangi_intersection
  mosque_religious
  government
  other
}

enum PlaceVerification {
  candidate      // imported or suggested, not yet reviewed
  desk_verified  // a reviewer confirmed it against two independent sources
  field_verified // physically confirmed (GPS reading on site by staff/trusted captain)
  rejected
}

model Place {
  id              String            @id @default(uuid()) @db.Uuid   // stable public ID
  slug            String            @unique                          // "khi-nipa-chowrangi"
  name            String                                            // "Nipa Chowrangi"
  nameUr          String?           @map("name_ur")                  // "نیپا چورنگی"
  aliases         String[]          @default([])                     // ["nipa", "nipa chowk", "nipa stop"]
  searchKeywords  String[]          @default([]) @map("search_keywords") // ["gulshan", "university road"]
  category        PlaceCategory
  lat             Float
  lng             Float
  /** Recommended pickup point when different from the place centroid (e.g. main gate). */
  pickupLat       Float?            @map("pickup_lat")
  pickupLng       Float?            @map("pickup_lng")
  pickupNote      String?           @map("pickup_note")              // "Main gate on University Road"
  cityId          String            @map("city_id")                  // "karachi" (same slug as pakistan-geo)
  area            String?                                            // neighbourhood: "Gulshan-e-Iqbal"
  parentPlaceId   String?           @map("parent_place_id") @db.Uuid // gate → campus
  verification    PlaceVerification @default(candidate)
  isActive        Boolean           @default(true) @map("is_active")
  popularity      Int               @default(0)                      // derived: routes/stops referencing it
  source          String                                            // "osm:node/123", "wikidata:Q…", "field:2026-11-20"
  sourceLicense   String            @map("source_license")           // "ODbL", "CC0", "own"
  verifiedAt      DateTime?         @map("verified_at")
  verifiedById    String?           @map("verified_by_id") @db.Uuid
  notes           String?
  createdAt       DateTime          @default(now()) @map("created_at")
  updatedAt       DateTime          @updatedAt @map("updated_at")

  parent   Place?  @relation("PlaceChildren", fields: [parentPlaceId], references: [id])
  children Place[] @relation("PlaceChildren")

  @@index([cityId, isActive, verification])
  @@index([category])
  @@index([popularity(sort: Desc)])
  @@map("places")
}
```

Plus a raw-SQL step in the same migration (Prisma cannot declare these):

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX places_name_trgm ON places USING gin (lower(name) gin_trgm_ops);
CREATE INDEX places_aliases_gin ON places USING gin (aliases);
```

**Link from routes** (additive, nullable, so it is backward-compatible):

- `RouteStop.placeRefId String? @db.Uuid` (FK → `places.id`, `ON DELETE SET NULL`)
- `DailyRoute.homePlaceRefId` and `DailyRoute.destPlaceRefId`

The existing `placeId` text columns keep holding legacy `local:*`/Google IDs and are not overloaded.

**PostGIS?** Not needed for M3. Karachi will have hundreds to low thousands of rows, and a bounding-box pre-filter plus haversine in SQL is enough. Revisit PostGIS when corridor queries over route geometry need `ST_DWithin` at scale (M7+).

**`CommunityArea`** is kept for analytics, but its coordinates are no longer trusted. Plan: stop the lat/lng overwrite, and use it only as a *demand signal* ("people keep typing 'Chase Up' in North Karachi → create a candidate Place").

---

## 3. Search behaviour

Implemented in the API (`GET /v1/geo/places/search?q=&city=karachi&near=lat,lng`):

1. Normalise the query: lower-case, strip punctuation, unify "chowrangi/chowk/chorangi", "e/-e-", Roman-Urdu spellings, and keep Urdu script as-is.
2. Score = exact name/alias match (100) > prefix (80) > trigram similarity × 60 > keyword hit (40). Add `log(popularity)` and a proximity boost when `near` is given.
3. Return only `isActive && verification ∈ {desk_verified, field_verified}`. Candidates are visible to admins only.
4. Merge with Photon results (M4): **catalogue results always rank first** and carry a "Verified place" marker. Photon results are labelled with their OSM area.

---

## 4. Karachi seed categories and *sources* (no coordinates invented here)

| Category | Primary source for **names** | Primary source for **coordinates** | Cross-check |
|---|---|---|---|
| Universities / colleges | HEC recognised-universities list (names, cities) | OSM (`amenity=university`, campus polygons → centroid; gates as `entrance=*` nodes) | Wikidata P625 (CC0); field GPS for main gates |
| Hospitals | Sindh Healthcare Commission / hospital websites | OSM `amenity=hospital` | Wikidata; field |
| Shopping malls / markets | Local knowledge + OSM `shop=mall` | OSM | Field |
| Business districts / office towers | I.I. Chundrigar Rd, Shahrah-e-Faisal towers, Clifton Block 4 etc. | OSM building/area polygons | Field |
| Residential areas / housing society gates | KMC/KDA/DHA/Bahria public scheme names | OSM `place=neighbourhood/suburb` (area centre); **gates from field GPS only** | Two-source rule |
| Airport | Jinnah International (KHI) | OSM aerodrome + terminal entrance | Wikidata Q… (CC0) |
| Railway stations | Pakistan Railways (Karachi City, Karachi Cantt, Drigh Road, Landhi …) | OSM `railway=station` | Wikidata |
| Bus terminals | Sohrab Goth, Cantt, Yousuf Goth, Northern Bypass terminals | OSM `amenity=bus_station` | Field |
| Chowrangis / landmarks | Nipa, Jail, Gulshan, Teen Talwar, Do Talwar, Numaish, Tower … | OSM junction/landmark nodes | Field |

**Forbidden sources**: Google Maps or Places coordinates (licence terms), scraping Yango or Bykea, or any guessed or hash-derived coordinate (including the current `pakistan-geo` and `landmark-resolve` outputs, which are imported as **name hints only**).

**ODbL note**: coordinates copied from OSM make that row an ODbL-derived record. That is fine for internal use and rendering. If we ever *publish the catalogue as a dataset*, the OSM-derived rows must be released under ODbL. Field-verified coordinates measured by our own staff are our own data (`sourceLicense = "own"`).

---

## 5. Verification workflow

```text
candidate ──(reviewer: 2 independent sources agree within 75 m)──► desk_verified
   │                                                                   │
   │                                     (on-site GPS reading ≤ 25 m accuracy,
   │                                      photo of gate/signage, staff or trusted captain)
   ▼                                                                   ▼
rejected                                                         field_verified
```

Rules:

- A Place appears to members only once it is `desk_verified` or higher.
- Every change keeps an audit row (who, when, old → new coordinate). Phase 1 can be a simple `place_audit` table, or reuse an existing admin log if one is added.
- Member-suggested places ("I couldn't find my pickup") create **candidates**, never live rows.
- Coordinates move only through review. Popularity is recomputed nightly from `RouteStop.placeRefId` counts and is never edited by hand.
- Admin UI (in `apps/admin`, currently a stub): a map-based review queue showing candidate vs OSM vs field point, with Approve, Adjust or Reject.

**Initial Karachi target**: about 150–250 high-value places (all major universities and their gates, 30 hospitals, 25 malls, airport + 6 rail + 5 bus terminals, 40 chowrangis/landmarks, 50 neighbourhood centres). This beats 373 unverified names.

---

## 6. Migration of existing data

1. Do not delete `pakistan-locations.json` yet. Keep it as the **city/area name list** for the existing dropdown pickers until M3 ships.
2. Write a one-off **read-only report** script listing existing `RouteStop`s whose coordinates equal a synthetic catalogue coordinate (exactly reproducible, because `hashOffset` is deterministic). This sizes how many live routes are affected.
3. After the catalogue is live, prompt affected captains to "confirm your pickup point on the map" (calm copy, no forced action). Never silently move a stop a member has published.

---

## 7. As implemented in M3 (2026-11-10)

### 7.1 Schema (`services/api/prisma/schema.prisma`, model `Place` → table `places`)

Implemented largely as proposed in §2. Changes from the proposal, and why:

| Proposal | Implemented | Reason |
|---|---|---|
| `pg_trgm` GIN on `lower(name)` + GIN on `aliases` (raw SQL) | One `search_text` column (normalised name, aliases, keywords, area and Urdu name, as `\| … \|` segments) with `@@index([searchText(ops: raw("gin_trgm_ops"))], type: Gin)` | Declared in Prisma itself, so future `prisma migrate dev` runs see no drift. One index serves exact, prefix, word and fuzzy matching. |
| `verifiedById` | `verificationNote` (text) | There are no reviewer accounts or admin UI yet; the note records how a row was verified. |
| `parentPlaceId` (gate → campus) | Not added | No gate data exists yet. Add it when field-verified gates arrive. |
| `RouteStop.placeRefId`, `DailyRoute.home/destPlaceRefId` | **Not added (deferred to M6)** | M3 must not change the route data model or builder. The web helper `catalogPlaceToPoint()` already sets `placeId: "catalog:<id>"` on route points. |
| — | `osmId` and `wikidataId` (both unique), `address`, `description` | Provenance and de-duplication; address only when OSM has `addr:*`. |
| `CommunityArea` stops overwriting lat/lng | **Not changed** | It sits in the route-save path, which M3 must not modify. Still open; tracked for M6. |

**DB-level integrity** (CHECK constraints in the migration):
- `lat`, `lng` and the pickup pair are within valid ranges.
- The pickup lat and lng must both be set or both be null.
- `slug` must be kebab-case.
- `popularity` must be ≥ 0.

Unique: `slug`, `osm_id`, `wikidata_id`.

Indexes:
- `(city_id, is_active, verification)`
- `category`
- `popularity DESC`
- `(lat, lng)`
- the trigram GIN index on `search_text`

**Migration**: `services/api/prisma/migrations/20261110120000_places_catalogue/migration.sql`. It is additive only: `CREATE EXTENSION IF NOT EXISTS pg_trgm`, two enums, one table, its indexes and CHECKs. No existing table is altered. It was generated with `prisma migrate diff` from the committed schema, then the extension and CHECKs were added.

### 7.2 Search (as built — `services/api/src/places/places.service.ts`)

- Query normalisation (`place-text.ts › normalizePlaceText`):
  - lower-cases, strips accents and punctuation, keeps any script (Urdu works);
  - unifies spellings: chorangi / chowrangee → chowrangi, chauk → chowk, univ → university, hosp → hospital, stn → station, intl → international.
  - The normalised text can never contain LIKE wildcards or the `|` delimiter.
- Ranking: exact name 100 > exact alias 90 > name prefix 80 > alias prefix 70 > word prefix 60 > substring 50, plus `word_similarity × 40` plus `ln(1 + popularity)`. Typos are matched with the trigram operator `q <% search_text`.
- Members only ever see `is_active AND verification IN (desk_verified, field_verified)`, enforced in one SQL predicate for every endpoint.
- Responses contain member-safe fields only (no `search_text`, notes, source or `is_active`) plus an `attribution` string ("Place data © OpenStreetMap contributors (ODbL), cross-checked with Wikidata (CC0)").

### 7.3 Sources and verification (as built)

The approach of §4 is implemented as a reproducible pipeline: `services/api/prisma/data/build-karachi-places.mjs`.

1. **Candidates**: OpenStreetMap via the Overpass API (ODbL-1.0). These are named features inside the Karachi urban bounding box, in the catalogue categories, that carry a `wikidata=Q…` link.
2. **Cross-check**: Wikidata `wbgetentities` (CC0). The item must exist and have a coordinate (P625), and that coordinate must agree with the OSM position within a category tolerance:

   | Category | Tolerance |
   |---|---|
   | mall | 300 m |
   | college, hospital, rail, bus | 500 m |
   | landmark | 600 m |
   | university | 1 km |
   | business district | 1.5 km |
   | residential area | 2.5 km |
   | airport | 3 km |

   The tolerance measures **identity** (same place), not pickup accuracy. Large areas legitimately have distant centres.
3. **Agreeing rows** → `desk_verified`, `is_active=true`, with `verified_at` set and a note stating the measured distance and "Not field-verified".
4. **Everything else** goes to `karachi-places.rejected.csv` (the review queue, never seeded), with a reason. Reasons include: military or air base, disused, private, no Wikidata coordinate, no Latin-script name, disagreement beyond tolerance, or a duplicate Wikidata item.
5. Names and aliases are copied from OSM (`name:en`, `name`, `alt_name`, `short_name`, `old_name`) and Wikidata (English label and aliases); the Urdu name comes from `name:ur` or the Wikidata `ur` label. **Nothing is invented.**

**Honest caveat**: Wikidata coordinates are sometimes imported from OSM or Wikipedia, so the two sources are not always independent. A desk check proves the place exists where both sources say. It does **not** prove the best pickup point. `pickupLat`/`pickupLng` stay empty until `field_verified`.

The seed (`services/api/prisma/seed-places.ts`, `pnpm --filter api prisma:seed:places`):
- validates every row first: coordinates, Karachi bounds, category, provenance, licence, and **active ⇒ verified**;
- rejects duplicate slug, OSM or Wikidata ids;
- upserts by `slug` in one transaction and never deletes;
- never overwrites `popularity`;
- reports database rows missing from the CSV without touching them.

### 7.4 Known gaps (as of M3)

- **Seeded today: 38 desk-verified Karachi places** (1 airport, 10 railway stations, 6 universities, 3 colleges, 2 hospitals, 16 landmarks); 13 candidates in the review queue. **Residential areas were not fetched** (public Overpass overloaded) — rerun the builder; **malls, bus terminals and business districts yielded 0** because their OSM objects lack Wikidata links.

- **Chowrangis, gates and business streets** rarely have Wikidata items, so the pipeline cannot desk-verify them. They need the field-verification workflow (§5), which is not yet built (no admin UI).
- **`area`** is filled only when OSM has `addr:suburb` or `addr:district`, so it's mostly empty. The proximity filter (`nearLat`/`nearLng`/`radiusM`) is the reliable way to find places by neighbourhood.
- **`popularity` is 0 for all rows** until usage is linked (M6), so "popular" currently means field-verified first, then alphabetical.
- **Synthetic `pakistan-geo` coordinates and the `landmarkOffset()` fake offsets** (§1) are still in use by the current pickers. They are replaced when M4/M6 switch the pickers to this catalogue.
