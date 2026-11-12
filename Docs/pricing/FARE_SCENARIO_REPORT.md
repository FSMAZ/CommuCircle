# Fare scenario report (unit-tested)

Inputs: pickup 3 km road-equivalent, trip 12 km, petrol Rs 268.68/L, demand off, commission 10%, round to Rs 5.

| Vehicle | Operating (trip+pickup) | Pickup compensation | Competitive | Balanced | Fair | Priority | Premium |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Motorcycle | 223.25 | 24.33 | 260 (net 234) | 295 (266) | 325 (293) | 370 (333) | 420 (378) |
| Rickshaw | 317.21 | 34.12 | 370 (333) | 415 (374) | 465 (419) | 530 (477) | 600 (540) |
| Standard car | 573.85 | 60.59 | 670 (603) | 750 (675) | 840 (756) | 955 (860) | 1085 (977) |

Source: `pnpm exec` / `node --test src/pricing/fare-formula.spec.ts` — 10/10 passed on 2026-11-12.

Also covered in the same suite: farther pickup raises fare; >15 km pickup suppressed; higher fuel raises fare; no double-count of pickup; approximate quality warning; custom min/max/confirm; demand only when enabled.
