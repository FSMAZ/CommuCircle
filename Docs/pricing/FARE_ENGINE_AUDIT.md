# Fare Engine Audit — CommuCircle

**Date:** 2026-11-12  
**Scope:** Existing booking, fare, fuel, commission, and calculator surfaces before completing the dynamic fare engine.

## 1. What already exists (reuse)

| Area | Location | Notes |
| --- | --- | --- |
| Fare formula | `services/api/src/pricing/fare-formula.ts` | Deterministic trip/pickup costs, bands, 5 strategies, custom quote, passenger breakdown |
| Pricing service | `services/api/src/pricing/pricing.service.ts` | OSRM legs, fuel stale flag, estimate snapshots, offer submit/accept/reject, admin fuel + simulate + metrics |
| HTTP | `pricing.controller.ts`, `pricing-admin.controller.ts` | `/v1/me/pricing/*`, `/v1/admin/pricing/*` |
| Schema | `FuelPrice`, `VehiclePricingProfile`, `PricingPolicy`, `FareCalculation`, `RideFareOffer`, `PricingAuditLog` | Migration `20261112150000_fare_engine` |
| Seed defaults | Same migration | Petrol/diesel/CNG/electric; bike/rickshaw/cars/EV; policy v1 commission 10% |
| Web API | `apps/web/src/features/pricing/pricing-api.ts` | estimate, offers, fuel list |
| Captain estimate UI | `captain-route-fare-estimate.tsx` | Per-km corridor charge + engine options |
| Rider offers UI | `fare-offers-panel.tsx` | Accept/reject + realtime `fare.offer` |
| Chat price tokens | `chat-offer.ts` | Negotiation text `[[cc:offer:]]` — parallel to locked fare offers |
| Routing | `services/api/src/routing/osrm.ts` | Used for trip + pickup road distance |

## 2. Legacy calculators (must stay compatible, then upgrade)

| Surface | File | Behaviour |
| --- | --- | --- |
| Hardcoded petrol | `apps/web/src/lib/commute-pricing.ts` | `PLATFORM_PRICING.petrolPkrPerLiter = 268.68` in frontend |
| API twin | `services/api/src/common/commute-pricing.ts` | Same constants for server helpers |
| Corridor table | `route-fare-panel.tsx` | Haversine × 1.25 segment fares |
| Savings | `savings-calculator.ts` | Uses `PLATFORM_PRICING` |
| Captain per-km | Captain registration `perKmChargePkr` | Manual rate; still shown as “your rate” |

**Contract to preserve:** `estimateCaptainRouteChargePkr(distance, perKm)` and chat seat offers must keep working. Engine options are additive, not a silent replace of the captain’s registered per-km rate until the captain submits a formal `RideFareOffer`.

## 3. Booking / payment contracts

- `RideRequest` + `PaymentMethod` (cash / easypaisa / jazzcash) — no fare amount column historically; **locked fare lives on `RideFareOffer.lockedFarePkr`**.
- No wallet ledger for commission settlement yet — commission is accounting on the offer only.
- Discovery / daily routes / OSRM drive endpoint remain the source of corridor geometry.

## 4. Gaps vs full mission

1. **Docs** — this audit + implementation plan (Phase 0).
2. **Admin UI** — API exists; admin page for fuel/simulate/metrics was missing.
3. **Driver offer from map contact** — estimate/submit helpers imported but offer UI incomplete.
4. **Frontend still hardcodes fuel** in `commute-pricing` for offline corridor tables.
5. **Demand / live traffic** — correctly disabled / marked unavailable (do not invent).
6. **Vehicle profile admin edits** — seed + list only; no PATCH UI yet.
7. **Actual vs estimated km** — metrics explicitly null until trip telemetry exists.
8. **Prisma generate EPERM** on Windows while API holds the query engine — types already include nullable `rideRequestId` and fare models after prior generate.

## 5. Compatibility risks

- Do not remove `perKmChargePkr` display; riders may already negotiate in chat.
- Do not recalculate historical `FareCalculation` rows with today’s fuel.
- Do not treat chat `[[cc:offer:]]` as a locked fare; only `RideFareOffer` acceptance locks PKR.
- Straight-line corridor tables must be labeled approximate when OSRM is not used.

## 6. Verdict

Core engine (Phases 1–11, 14–16 backend) is largely implemented. Remaining work is **documentation, admin/simulator UI, wiring offer submit into contact/chat flows, and advancing legacy calculators to prefer verified fuel + road estimates**.
