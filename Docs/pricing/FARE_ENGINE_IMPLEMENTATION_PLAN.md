# Fare Engine Implementation Plan

## Goal

Production-grade, explainable, configurable PKR fare engine integrated into CommuCircle — not a separate demo.

## Formula baseline (locked in code)

See `services/api/src/pricing/fare-formula.ts`.

1. **Trip operating** = fuel + maintenance/depreciation + time  
2. **Pickup operating** = same for driver→origin (optional)  
3. **Pickup compensation** = pickup operating × band factor (≤100%)  
4. **Base** = vehicle base + trip operating + pickup compensation  
5. **Demand** = × multiplier only when policy.demandEnabled and a verified signal exists (currently off)  
6. **Suggested** = strategies target net ≥ operating × multiple and ≥ earnings floor; commission separate  
7. **Custom** = validated min/max + confirm for extremes  
8. **Accepted** = `lockedFarePkr` snapshot; never recomputed with new fuel

Traffic: always `unavailable` until a licensed provider is wired.

## Stage map

| Phase | Status | Work |
| --- | --- | --- |
| 0 Audit | Done | This docs pair |
| 1 Core module | Done | `PricingModule` + `FareCalculationService` via `PricingService` / `fare-formula` |
| 2 Fuel | Done (API) | DB history + stale + admin set; mark live=false |
| 3 Vehicles | Done (seed) | 7 profiles; admin edit UI later |
| 4 Route legs | Done | OSRM trip + pickup; approximate fallback |
| 5 Formula | Done | Line items in calculation `breakdown` JSON |
| 6 Pickup bands | Done | Policy JSON bands |
| 7 Options | Done | Up to 5 strategies |
| 8 Custom | Done | `quoteCustomFare` + preview endpoint |
| 9 Offer workflow | Done (API) + UI polish | submit / accept / reject / expire / idempotency |
| 10 Rider transparency | Done | passenger view fields on estimate + offers panel |
| 11 Fairness | Done (baseline) | floors/caps/eligibility; GPS fraud = future |
| 12 Admin UI | In progress | Fuel set + simulate + metrics page |
| 13 Simulator | In progress | Admin simulate POST |
| 14 DB/API | Done | Migration applied |
| 15 Tests | Done (unit) | `fare-formula.spec.ts` in API test script |
| 16 Observability | Done (baseline) | FareCalculation + audit log + metrics |
| 17 Acceptance | In progress | Upgrade calculators; contact offer send |

## Calculator upgrade policy

1. **Captain route estimate** — keep registered per-km charge; show engine options underneath from `/v1/me/pricing/estimate`.  
2. **Route fare panel / savings** — fetch latest verified petrol when authenticated; label hardcoded values as offline fallback, never “live”.  
3. **Map contact** — estimate → pick strategy or custom → `submitFareOffer` to peer route owner.  
4. **Chat tokens** — remain for negotiation; locked offers are authoritative.

## Deployment

1. `pnpm exec prisma migrate deploy` in `services/api`  
2. Restart API so Nest loads `PricingModule`  
3. Admin: set fuel if OGRA changes (`POST /v1/admin/pricing/fuel-prices`)  
4. Rollback: reverse migration only if no production offers exist; otherwise leave tables and disable policy `active`

## Known limitations

- No live traffic or live pump feed  
- Demand multiplier off until supply signals exist  
- Commission is accounting-only (no wallet deduct)  
- Distant pickup never charges rider 100% deadhead  
- Windows may need API stop before `prisma generate`
