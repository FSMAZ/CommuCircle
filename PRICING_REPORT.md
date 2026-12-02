# CommuCircle — Pricing Flow Report (local test + code audit)

Date: 2026-11-19 · Branch: `main` (commit `0bc282c`) · Environment: local only (Docker Postgres `localhost:5433`, API `:3001`, web `:3000`).
No code was changed and nothing was committed. Only this report and `pricing_shots/` were added to the repo. All test data uses `@commucircle.test` accounts that were created for this test. No `.env` values, keys or real users appear here.

---

## 1) Summary (5 lines)

1. **Platform commission EXISTS in code: 10% on every fare-engine offer** (`commission_rate = 0.10`). The Captain's screen shows "You net X after a Y platform fee". No money is actually collected, though, because there is no payment gateway.
2. **There is no annual fee** for either Captain or Circler (MISSING). There is also no wallet, gateway, escrow or "paid" step. Payment is manual (Cash / EasyPaisa / JazzCash, paid directly to the Captain).
3. **There are 4 different pricing systems, and each shows a different price for the same trip.** Example, Circler B (~10 km): request page **Rs 155**, corridor table **Rs 185**, Captain per-km × km **≈ Rs 309**, fare engine "balanced" **Rs 475**. The final price agreed in chat was **Rs 300**.
4. Each rider is priced separately (pickup → drop). **There is no shared-cost split between multiple riders** (MISSING), and **no per-rider fare is shown after the ride** (MISSING).
5. Stress tests found real bugs: the same rider can have **two "AGREED FARE"s at once** (Rs 475 + Rs 690). The API accepts a **per-km rate of −10 / 0 / 99,999,999**. A 0 km trip shows a Rs 150 fare. Chat "agreement" is only a text token (not recorded on the server).

---

## 2) Part A — answers to the 8 questions

### Q1. Annual fee (Captain / Circler)
**MISSING.** The code has no annual, yearly, subscription, membership, renewal or grace-period fee.
- Searched `services/api/src`, `services/api/prisma`, `apps/web/src`, `apps/admin/src` for `annual|yearly|subscription|membership|renew|grace`. The only hits are a savings "Yearly projection" (`apps/web/src/features/dashboard/savings-calculator.ts:169`, `amount-saved-panel.tsx:195`). That is a savings estimate, not a fee.
- `FeatureEntitlement` (`services/api/prisma/schema.prisma:639-652`) is only used for the `live_location` flag (`services/api/src/me/settings.controller.ts:81-93`). Nothing grants it through a payment.
- So the amount, currency, due date, renewal, grace period and the consequence of not paying are all **MISSING**.

### Q2. Per-KM rate: source, formula, custom, caps, who sets it
There are four separate paths:

| # | System | Where | Formula | Who sets it |
|---|---|---|---|---|
| A | **Fare engine** (formal offers) | `services/api/src/pricing/fare-formula.ts:151-171, 195-329` | trip cost = fuel (km ÷ km_per_unit × fuel price) + km × (maintenance + depreciation) + minutes × driver time. Then driver target net = max(operating × strategy multiple, minimum driver earning) → gross = net ÷ (1 − commission) → floor at max(gross, base fare + operating, vehicle min, policy min) → round to Rs 5 (`:146-149`, `:263-300`). Multiples: 1.05 / 1.18 / 1.32 / 1.5 / 1.7 (`migrations/20261112150000_fare_engine/migration.sql:181`) | Admin (vehicle profiles + policy in the DB). The Captain picks a strategy or a custom amount. |
| B | **Captain per-km rate** (wizard) | `apps/web/src/features/dashboard/become-driver-wizard.tsx:160-167, 202-212` + `apps/web/src/lib/commute-pricing.ts:276-281` | suggested = round5((fuel price ÷ km/L × 0.5) × 2.2), at least 8; tiers: base (+2 if AC), +2, +4, +6, **Custom**, **Flexible** | **Captain** |
| C | **Corridor/stop table** (route "Fares" tab) | `apps/web/src/lib/commute-pricing.ts:8-20, 53-80, 167-255` | Rs 35 boarding + km × (fuel ÷ mileage × 0.5), km = straight line × 1.25, round Rs 5, clamp Rs 50–2500 | Platform constants (shown as "Rates are platform-fixed", `apps/web/src/features/routes/map/route-fare-panel.tsx:123`) |
| D | **Request "suggested" price** | `apps/web/src/lib/commute-pricing.ts:258-269`, used in `features/discovery/ride-requests-page.tsx:55-64` and `features/driver-dashboard/driver-dashboard-page.tsx:1257-1269` | Same as C, but uses the fixed sedan reference (11 km/L) and ignores the Captain's car | Platform constants |

- **Custom rate allowed?** Yes. The wizard has a "Custom rate" option (`become-driver-wizard.tsx:209, 745-757`). The fare engine accepts a custom amount (`fare-formula.ts:331-421`). In chat, either side can type any price (`features/discovery/chat-panel.tsx:313-321`).
- **Caps:**
  - Fare engine: policy minimum Rs 50 and maximum Rs 8000 (`fare-formula.ts:360-373`). Driver net must be at or above the vehicle's minimum driver earning (`:376-382`). The request body allows up to Rs 100,000 (`pricing.dto.ts` `CustomPreviewDto`/`SubmitOfferDto` `@Max(100_000)`).
  - Corridor table: Rs 50–2500 (`commute-pricing.ts:17-18`).
  - **Captain per-km has no server-side cap.** `services/api/src/me/captain-setup.dto.ts:67-69` has only `@Type(() => Number)`, with no `@Min`/`@Max`. The only client checks are HTML `min={5}` (`become-driver-wizard.tsx:751`) and `> 0` (`:342-346`).
  - Chat offer: 1–999,999 (`chat-panel.tsx:314`).
- **Who sets the rate:** The Captain sets the per-km rate and sends formal offers (a Circler gets `DRIVER_ONLY`, `pricing.service.ts:162-167`). In chat, **both** sides can propose and accept.

### Q3. How distance is calculated / fare for a rider who gets off midway
- **Fare engine:** road distance from **OSRM** (`pricing.service.ts:512-520` → `routing/osrm.ts:191+`). It uses the configured `OSRM_URL` first, then the **public demo server `router.project-osrm.org`** (`osrm.ts:115-123`). If both fail, it falls back to straight line × 1.25 and an 8.5 m/s speed (`osrm.ts:78-105`), with quality marked `approximate` and a warning (`fare-formula.ts:203-212`). Google Maps is **not used** for pricing.
- **Corridor table / request suggestion:** always straight line (haversine) × 1.25 (`apps/web/src/lib/commute-pricing.ts:118-131, 218, 262`).
- **Rider getting off midway:** each rider is priced for **their own pickup → drop**, not the full route.
  - Fare engine: origin → the rider's destination (the client sends `origin`/`destination`; `pricing.service.ts:453`).
  - Corridor table: gives "stop → end" and "segment" fares (`commute-pricing.ts:214-243`). There is **no** "home → my drop-off" row. A rider who boards at home and gets off at Stop 2 has to add segments by hand.
  - Tested: rider A 4.43 km, B 10.31 km, C 14.08 km (OSRM road distance; the straight-line targets were ~3/8/12 km).

### Q4. Multiple riders / cost split / rounding
- **A shared-cost split is MISSING.** No code divides the Captain's trip cost between riders. Each rider gets an independent fare. The Captain estimate only multiplies per-seat × seats (`commute-pricing.ts:296-301`, `captain-route-fare-estimate.tsx:99-107`).
- **Rounding:** fare engine rounds to the nearest Rs 5 (`fare-formula.ts:146-149`, policy `round_to_pkr = 5`). Commission and net are rounded to 2 decimals (`:142-144, 281-282`). The corridor table rounds to Rs 5 (`commute-pricing.ts:78, 147-148`). The Captain estimate rounds to Rs 1 and km to 0.1 (`commute-pricing.ts:295-296`). Chat offers round to whole rupees (`features/discovery/chat-offer.ts:20, 25`).
- Tested (fare engine, standard_car, no pickup leg):

| Rider | Road km | competitive | balanced | fair | priority | premium |
|---|---|---|---|---|---|---|
| A (Star Gate) | 4.43 | 235 | **— (missing)** | **— (missing)** | 260 | 295 |
| B (Drigh Road) | 10.31 | 445 | 475 | 535 | 605 | 690 |
| C (Nursery) | 14.08 | 550 | 620 | 690 | 785 | 890 |

  For short trips, "balanced" and "fair" are dropped because their rounded fare is not higher than the previous option (`fare-formula.ts:280`). See Bug B4.

### Q5. Does the app touch money?
**NO. The app does not move money.** It only shows the fare. Payment happens outside the app.
- `PaymentMethod` enum is `cash | easypaisa | jazzcash` with the comment "manual settle — no PSP yet" (`services/api/prisma/schema.prisma:59-64`). It is stored per ride request (`schema.prisma:377-379`) and as a profile preference (`:139-140`).
- UI hints: "Pay in person at pickup", "Send to wallet after the ride" (`apps/web/src/constants/roles.ts:31-47`). The request page shows "Pay via Cash".
- Gateway: **MISSING**. `services/api/.env.example:25-27` says "Payments: BLOCKED until a provider (Stripe/JazzCash/etc.) is configured" (keys are commented out). No Stripe/JazzCash/EasyPaisa API calls exist.
- Notification types `PAYMENT_*`, `ESCROW_HELD/RELEASED`, `PAYOUT_UPDATED` exist (`services/api/src/notifications/notification.types.ts:54-65`) but **nothing uses them**.
- The Captain wizard collects **bank name, account name and IBAN** under "Payout details" (`become-driver-wizard.tsx:179-181, 347-351, 758+`), but **there is no payout code**.
- The Circler "Wallet" tab is in the menu (`features/dashboard/member-dashboard-page.tsx:122`) but has **no screen**. `?tab=wallet` falls back to Home.

### Q6. Commission check — see Section 3 (verdict: YES).

### Q7. Where the rate is agreed
There are two separate, unconnected mechanisms:
1. **Chat (before the ride):** A Circler or Captain sends "Price offer: Rs X" and the other side taps "Accept" → "Agreed: Rs X 🤝". This is **only a text token inside the chat message** (`[[cc:offer:N]]`/`[[cc:accept:N]]`, `features/discovery/chat-offer.ts:1-35`). The "agreed" price is worked out in the browser from the latest accept token (`chat-panel.tsx:240-262`). **The server has no fare field.** `RideRequest` has no price column (`schema.prisma:360-392`), and `CommuteTrip` has no fare (`schema.prisma:449-474`).
2. **Fare offer (before the ride):** The Captain submits an offer (`POST /v1/me/pricing/offers`, `pricing.service.ts:122-267`) that expires after 15 minutes (`migration.sql` `offer_ttl_minutes = 15`). The Circler Accepts or Rejects (`:289-367`). On accept, `locked_fare_pkr` and `accepted_at` are **recorded** (`:318-325`). The UI for this is `RouteContactChat` (Captain) and the "Fare offers" panel (Circler, `features/pricing/fare-offers-panel.tsx`).
- **Recorded?** The fare-engine offer: yes (`ride_fare_offers`, `fare_calculations`). The chat agreement: only as message text. After the ride: **nothing is recorded (MISSING).**
- The offer is **not linked to the ride request** in the UI flow. `rideRequestId` was `null` in all tested offers, and cancelling the request did not change the offers.

### Q8. Edge cases that can break (tested results in Section 5)
0 km → still a fare (Rs 150). Very short trips lose strategy options. A single rider works. Rider cancel does not affect offers. Captain changing the rate after acceptance creates a second agreed fare. Negative/NaN/huge amounts are blocked on fare-engine endpoints but **not** on the per-km rate. Currency is hard-coded to PKR (an extra `currency` field gets HTTP 400). Chat agreement can be faked by typing the token.

---

## 3) Commission verdict: **YES** (in code, 10%). It is not collected yet, because there is no payment system.

Evidence:
- DB column `pricing_policies.commission_rate` (`services/api/prisma/migrations/20261112150000_fare_engine/migration.sql:48`). The seeded active policy sets it to **`0.10`** (`:170`). Prisma `commissionRate` (`schema.prisma:733`).
- Per-offer `platform_fee_pkr` (`migration.sql:108`, `schema.prisma:797`).
- Math: `keep = 1 - commissionRate` (`fare-formula.ts:258`). `platformFeePkr = fare × commissionRate` and `driverNetPkr = fare − fee` (`:281-282`, `:374-375`). The gross fare is grossed up so the Captain gets the target **after** the fee (`:270`).
- Stored on every offer: `platformFeePkr: platformFee` (`pricing.service.ts:261`). Shown to the Captain: "You net Rs X after a Rs Y platform fee" (`apps/web/src/features/pricing/fare-offers-panel.tsx:78-79`). Error text: "After commission the driver would earn…" (`fare-formula.ts:380`).
- Tested live: Rs 475 offer → net Rs 427.5, fee Rs 47.5. Rs 7,999 custom → fee Rs 799.9.
- Also: the client constant `baseBoardingPkr: 35` is commented "Flat boarding / **platform fee** per seat ride" (`apps/web/src/lib/commute-pricing.ts:15-16`). It is added to every corridor/request suggestion, but no code takes it as platform revenue (it goes into the price the Circler pays the Captain).
- Search terms with no relevant hits: `service_fee`, `take_rate`, `markup` (only HTML sanitiser comments), `cut`.

**Contradiction:** if the product promise is "no commission", the fare engine breaks it. Circlers pay ~11% more than the Captain's target, and the Captain sees a "platform fee" line.

---

## 4) Screenshots — `pricing_shots/`
All screenshots: Playwright + system Chrome, **390×844 viewport, deviceScaleFactor 3 (1170×2532 PNG)**, mobile/touch, light theme, local data only.
Test data:
- Route **"Malir Halt → Saddar (pricing test)"**, owned by **Test Captain** (Suzuki Cultus, petrol, 14 km/L, Rs 30/km, 3 seats). Drop-offs: Star Gate, Drigh Road Station, Nursery.
- Circlers: **A** → Star Gate (4.43 km road; its request was cancelled during the stress test), **B** → Drigh Road (10.31 km), **C** → Nursery (14.08 km).
- Wizard shots use a separate test account, "Wizard Test" (CNIC `00000-0000000-0`, dummy one-colour images).
- The black "N" circle bottom-left is the Next.js dev badge, not app UI.

| File | Role / user | What it shows |
|---|---|---|
| `03_rate_suggest_captain_route_fares.png` | Captain, route → Fares tab | Platform corridor estimate: Rs 305 full corridor (22.1 km), stop → end fares, "~12.2/km + Rs 35 boarding", "not a locked offer" |
| `03b_rate_suggest_captain_segment_table.png` | Captain, same | Segment table (Malir Halt → Star Gate Rs 80, …) and the text "Rates are platform-fixed" |
| `03c_rate_suggest_captain_wizard_tiers.png` | Wizard Test (Circler → Captain), step 3 | Per-km tiers Rs 27/29/31/33/km, Custom, Flexible (petrol, 11 km/L, AC) |
| `04_custom_rate_captain_chat_before_send.png` | Captain, Seats tab, chat with Circler B | Typing a custom counter price of Rs 300 in the "Your price / seat" box |
| `04b_custom_rate_captain_chat_sent.png` | Captain, same | "Price offer: Rs 300" sent |
| `04c_custom_rate_captain_wizard.png` | Wizard Test, step 3 | "Custom charge per km (Rs)" = 45 |
| `05_requests_rate_circler.png` | Circler B, request detail | "Price: Rs 155 suggested · agree in chat", "Pay via Cash", "System suggests Rs 155 / seat" |
| `05b_requests_rate_captain.png` | Captain, Requests tab | No pending requests and **no price** on the Captain's Requests tab (accepted riders move to Seats) |
| `05c_seats_chat_offer_received_captain.png` | Captain, Seats tab | Circler B's "offered Rs 155", with Accept |
| `06a_chat_offer_circler.png` | Circler B | Circler sends "Price offer: Rs 155" (system suggestion) |
| `06a_chat_counter_received_circler.png` | Circler B | Captain's counter of Rs 300 received |
| `06_chat_rate_agreed_circler.png` | Circler B | "🤝 Seat price agreed Rs 300" + "Agreed: Rs 300" (also shows plain "300"/"0" text messages left by earlier test runs) |
| `06b_chat_rate_agreed_captain.png` | Captain, Seats tab | The same agreement seen from the Captain's side |
| `09_validation_zero_price_no_feedback.png` | Circler B | Price box = 0 → Send offer: **nothing happens and no error is shown** (silent ignore) |
| `09b_validation_captain_wizard_step1.png` | Wizard Test, step 1 | "Enter your full CNIC number." |
| `09c_validation_zero_perkm.png` | Wizard Test, step 3, custom = 0 | "Choose a per-km rate or pick Flexible / discuss." |
| `10_fare_offers_circler_two_agreed.png` | Circler B, Requests tab | Fare offers panel: **two "AGREED FARE · ACCEPTED" (Rs 690 and Rs 475)** for the same trip + an expired Rs 7,999 offer (bug evidence) |

**MISSING screens (do not exist in the app, so nothing was built or captured):**
- `01` Annual fee, Captain side — MISSING
- `02` Annual fee, Circler side — MISSING
- `07` After-ride fare / per-rider breakdown — MISSING (`CommuteTrip` stores no fare; "I'm leaving now"/trip finish has no fare summary)
- `08` Payment / "paid" confirmation — MISSING (only the "Pay via Cash" label; the Wallet tab has no screen)
- The Captain-side **fare-engine offer composer** (`RouteContactChat`, "Suggested fares / Send fare offer") and the "Your route estimate / Suggested fares" card (`CaptainRouteFareEstimate`) exist in code. They were **not captured**: they only appear from the map "contact person" flow and the new-route builder, which I did not reach with the seeded data. The fare-engine numbers for them were tested through the API (Section 2 Q4).

---

## 5) Stress test (actually executed: API + UI)

| # | Case | What happened | What should happen | Result |
|---|---|---|---|---|
| 1 | 0 km trip (origin = destination) | 200, tripKm 0, fare **Rs 150** (competitive only) | Refuse or warn "same pickup and drop" | **FAIL** |
| 2 | Very short trip (~100 m → 0.21 km) | Rs 150 (vehicle minimum), one option | Minimum fare is acceptable; should be clearly labelled | PASS (minimum applied) |
| 3 | Short trip 4.43 km | Only competitive/priority/premium; **balanced missing**. Submitting "balanced" → 400 `OPTION_UNAVAILABLE`, but the UI default is "balanced" (`route-contact-chat.tsx:38-39`) | All 5 options, or the UI picks one that exists | **FAIL** |
| 4 | Single rider | Priced independently; offer → accept works | — | PASS |
| 5 | Three riders at different km | Rs 235 / 475 / 620 (separate fares, no split) | Per-rider fare | PASS (but cost split is MISSING) |
| 6 | Custom 0 | `INVALID_AMOUNT` "Enter a fare above zero" | Reject | PASS |
| 7 | Custom −50 | 400 "must not be less than 0" | Reject | PASS |
| 8 | Custom "NaN" / null | 400 "must be a number" | Reject | PASS |
| 9 | Custom 12.345 | `INVALID_AMOUNT` "at most two decimal places" | Reject | PASS |
| 10 | Custom 49 (< Rs 50) | `BELOW_MINIMUM` | Reject | PASS |
| 11 | Custom 60 | `BELOW_DRIVER_FLOOR` (net Rs 54 < Rs 120) | Reject | PASS |
| 12 | Custom 8001 / 100001 / 1e9 | `ABOVE_MAXIMUM` / 400 | Reject | PASS |
| 13 | Custom **7,999** for a 10 km trip (17× balanced) | Preview ok. **Offer created** (UI always sends `acknowledged: true`, `route-contact-chat.tsx:111`) | At least a sanity cap or a real confirmation | **FAIL (risk)** |
| 14 | Strategy + custom together | 400 `OFFER_CHOICE` | Reject | PASS |
| 15 | Captain offers to own route | 400 `SELF_OFFER` | Reject | PASS |
| 16 | Circler submits an offer | 403 `DRIVER_ONLY` | Reject | PASS |
| 17 | Captain tries to accept their own offer | 403 `NOT_PARTICIPANT` | Reject | PASS |
| 18 | Rider accepts the same offer twice | 200, still accepted (idempotent) | Idempotent | PASS |
| 19 | Rider rejects after accepting | 400 `OFFER_CLOSED` | Reject | PASS |
| 20 | **Captain changes the rate after acceptance** (new "premium" offer to the same rider, rider accepts) | **Both accepted**: Rs 475 and Rs 690 shown as "AGREED FARE" (screenshot 10) | Earlier accepted offer is cancelled or superseded; one agreed fare | **FAIL** |
| 21 | Rider cancels the ride request | Request cancelled; offers unaffected (they were never linked, `rideRequestId` null) | Linked offers cancelled | **FAIL** |
| 22 | Offer expiry | Pending Rs 7,999 offer → "OFFER · EXPIRED" after 15 min | Expire | PASS |
| 23 | Extra `currency: "USD"` field | 400 "property currency should not exist" | Single-currency PKR is fine | PASS (PKR only) |
| 24 | Negative tolls | 400 | Reject | PASS |
| 25 | ~141 km trip | Premium option silently dropped (> Rs 8000 cap) | Acceptable; could explain | PASS (minor) |
| 26 | **Captain per-km = −10, 0, 99,999,999** via `PATCH /v1/me/captain-setup` | **200, saved** (99,999,999 stored); restored to 30 afterwards | 400 validation | **FAIL** |
| 27 | Wizard per-km custom 0 (UI) | "Choose a per-km rate or pick Flexible / discuss." (screenshot 09c) | Reject | PASS (client only) |
| 28 | Chat price 0 (UI) | Silently ignored, no message (screenshot 09) | Show an error | **FAIL (UX)** |
| 29 | Chat agreement integrity | Code review: agreement = any message containing `[[cc:accept:N]]`, and the last one wins (`chat-panel.tsx:240-249`). Your own accept also counts. Not tested by typing a forged token. | Server-side agreement record | **FAIL (by code, not run)** |

---

## 6) Bugs / risks (by severity)

**High**
- **B1. Commission exists** (10% `platform_fee_pkr`) while there is no payment system. This is a product/legal mismatch if marketing says "no commission". It also inflates every fare-engine price by ~11% (`fare-formula.ts:258-282`, `migration.sql:170`).
- **B2. Several agreed fares for one rider.** Accepting a new offer does not cancel the earlier one (`pricing.service.ts:289-336`). Screenshot 10.
- **B3. Four inconsistent prices for one trip:** Rs 155 (request) vs Rs 185 (corridor) vs ≈Rs 309 (Captain per-km) vs Rs 475 (engine). The agreed chat price (Rs 300) is never written back, so the request still says "Rs 155 suggested" after the agreement (screenshot 06).
- **B4. Per-km rate has no server validation** (`captain-setup.dto.ts:67-69`). Negative, zero or absurd values are stored.

**Medium**
- **B5.** Short trips lose the "balanced"/"fair" options (`fare-formula.ts:280`), but the UI defaults to "balanced" → `OPTION_UNAVAILABLE`.
- **B6.** Chat price agreement exists only in the browser, from message tokens (`chat-offer.ts`, `chat-panel.tsx:240-262`). The server has no record, so it can be faked and gives no evidence in a dispute.
- **B7.** Offers are not linked to ride requests or trips. Cancelling a request leaves the agreed fare in place.
- **B8.** The UI custom offer always sends `acknowledged: true` (`route-contact-chat.tsx:111`), which skips the "above/below every suggested fare" confirmation.
- **B9.** Pricing depends on the public OSRM demo server when `OSRM_URL` is not set (`osrm.ts:115-123`). It falls back to straight line × 1.25.
- **B10.** "Rates are platform-fixed" text (`route-fare-panel.tsx:123`) contradicts the Captain custom/flexible rate.

**Low**
- **B11.** 0 km trips are priced (Rs 150).
- **B12.** The fare-engine contact chat hard-codes `vehicleCode: "standard_car"` (`route-contact-chat.tsx:80`), and the estimate card defaults to `standard_car` (`captain-route-fare-estimate.tsx:36`) instead of the Captain's actual vehicle.
- **B13.** A chat price of 0 is silently ignored (`chat-panel.tsx:314`).
- **B14.** Bank/IBAN is collected for "Payout details", but no payout exists. Unused `PAYMENT_*`/`ESCROW_*` notification types.
- **B15.** `services/api/src/common/commute-pricing.ts` is a server copy of the client fallback math, but nothing in `services/api/src` uses it (dead code that can drift).
- **B16.** Offer responses right after submit/accept return `tripKm: null` etc. (`serializeOffer` without `calculation`), though the list endpoint fills them.

---

## 7) What is SAFE to show in the video vs what is unreliable

**SAFE (works and is stable):**
- Captain route → **Fares tab** corridor table (03/03b). Label it "approximate".
- Captain wizard step 3: **per-km tiers + custom rate** (03c/04c) and its validation (09c, 09b).
- **Chat negotiation**: Circler offers system price → Captain counters → Circler accepts → "🤝 Seat price agreed" (05, 06a, 04/04b, 06, 06b). Use a fresh chat with no stray test messages.
- "Pay via Cash" label = "you pay the Captain directly".

**Unreliable / do not show yet:**
- Anything mentioning **annual fee, wallet, payment, paid confirmation, after-ride split**: these are MISSING.
- The **Fare offers** panel (10). It can show two agreed fares and reveals the "platform fee" concept to Captains.
- **Comparing prices across screens.** The request "suggested" price, corridor table, Captain per-km and engine all disagree.
- Claims of "**no commission**": the code has a 10% platform fee in the fare engine.
- Short trips (< ~5 km) with the fare-engine composer (missing "balanced").

---

### Paths
- Report: `C:\Users\RB Computers B2\Documents\MSFZAN Product\CommuCircle\PRICING_REPORT.md`
- Screenshots: `C:\Users\RB Computers B2\Documents\MSFZAN Product\CommuCircle\pricing_shots\`
- Test scripts (outside the repo, scratchpad): `seed-pricing-test.js`, `seed-wizard.js`, `stress.mjs`, `stress2.mjs`, `flow*.mjs`, `wizard.mjs`. These created 5 local `@commucircle.test` accounts in the local Docker DB only.
