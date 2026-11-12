# Map Reverse Engineering — Yango

**Date of observation**: 2026-11-10
**Method**: Public pages only, viewed in a desktop browser. The pages were Yango's marketing sites, the public web ordering page, App Store text, the privacy notice, and the browser's own list of loaded network resources (`performance.getEntriesByType('resource')`).
**Not done (by rule)**: no login, no account, no app binary analysis, no private API calls, no API-key extraction. The web order flow was stopped at the point where Yango requires a phone-number login.

Confidence labels used throughout:

- **VERIFIED**: directly observed in a browser or stated on Yango's own public page
- **INFERENCE**: reasonable conclusion from verified evidence, not directly confirmed
- **UNKNOWN**: could not be observed without logging in, using the mobile app, or private access

---

## 0. Sources

| # | Source | What it gave us |
|---|---|---|
| Y1 | https://yango.com/en_int/our_services | Yango lists **MAPS** as a first-party product ("Easy city navigation — by car, public transport, or on foot") |
| Y2 | https://yango.com/en_pk/ | Pakistan landing page; links to **"Order via browser"** and per-city pages (Karachi, Lahore, Islamabad …) |
| Y3 | https://yango.com/en_int/order/?from=order_PK | Public web ordering UI: map, From/Where-to fields, suggestions (observed until the login wall) |
| Y4 | https://apps.apple.com/ae/app/yango-taxi-food-delivery/id1437157286 | Official feature claims: "Smart destinations" and "Multiple destinations, one route" |
| Y5 | https://yango.com/en_pk/city/karachi/airport/ | Dedicated Karachi airport (KHI) landing page, which shows airports treated as first-class destinations |
| Y6 | https://yango.com/legal/yango_privacy_notice/en | Data categories: geolocation, pick-up point, destination point, route, and the "repeat order" feature |
| Y7 | https://tech.yango.com | B2B tech site; it says nothing about a public maps or routing API |

Screenshots taken during the session are referenced as **[S-Y1]…[S-Y3]** below. They were captured in the Claude desktop browser pane and are described in text, because they are not committed to the repo.

---

## A. Map interface

| Behaviour | Finding | Label | Evidence |
|---|---|---|---|
| Map rendering | Full-bleed vector map behind floating cards: a header card, an address card (From / Where to?) and a tariff-grid card. The map is the background, not a panel. | VERIFIED | [S-Y1] on Y3 |
| Map engine | The page loads `js.api.maps.yango.com/3.0/` plus `jsapi3/yango/main.js`, `vector.js` and `distribution.js`, and app chunks named `ya-map.*.js`, `map-desktop.*.js` and `default-map-styles.*.js`. A global `yangomaps` object exists. | VERIFIED | Network resource list on Y3 |
| Engine lineage | The "jsapi3" naming, the `Ya` global, the `mc.yandex.ru/watch` counter and the `@yandex-int/turboapp-taxi` webpack chunk name all point to a **white-label build of the Yandex Maps JavaScript API v3** hosted on Yango domains. | INFERENCE (strong) | Same network list. Yango does not state this publicly. |
| Map tiles | Vector rendering (`vector.js`). Tile URLs were not seen in the main-thread resource list, so they are probably fetched from a worker. | INFERENCE | — |
| Default location | With browser geolocation unavailable, the map defaulted to central Moscow. A modal then said *"Moscow is outside the ride-hailing service area … Change address"*. | VERIFIED | [S-Y1] |
| Coverage check | A `js.api.maps.yango.com/services/coverage/v2` call happens before ordering is allowed. | VERIFIED | Network list |
| Zoom / pan | Standard drag-pan and wheel-zoom on desktop. Mobile gestures were not observed. | VERIFIED (desktop) / UNKNOWN (mobile) | — |
| Current location | The page shows "No access to geoposition" when the browser denies location. | VERIFIED | Page text on Y3 |
| Pickup pin | A large red "lollipop" pin sits on the map (the From point). | VERIFIED | [S-Y2] |
| Pin drag / map-under-pin pickup selection | — | UNKNOWN (needs a logged-in session or the mobile app) | — |
| Entrance numbers | Both From and Where-to have an **"Add entrance No."** affordance, which refines the pickup inside a building or compound. | VERIFIED | Page text on Y3 |

## B. Search and suggestions

| Behaviour | Finding | Label | Evidence |
|---|---|---|---|
| Empty-query suggestions ("zero suggest") | Focusing **Where to?** with no text immediately listed transport hubs for the current region: an airport terminal, a railway terminal and a highway POI. | VERIFIED | [S-Y2]; endpoint `…/persuggest/v1/zerosuggest` |
| Type-ahead | Typing "Dolmen Mall Karachi" returned 4+ POI results. Each had a **highlighted matched text**, a **category** ("Shopping mall", "Sale and lease of commercial real estate"), a **hierarchical address** ("Province of Sindh, Karachi, Clifton …"), a **distance from the current map centre** (≈4,184 km, because the map was centred on Moscow) and a chevron. | VERIFIED | [S-Y3]; endpoint `…/persuggest/v1/suggest` |
| Personalisation | The endpoint is literally called `persuggest` (personalised suggest). The App Store says Yango "will suggest destinations … based on your ride history, like first offering 'home' … on weekday evenings". | VERIFIED (claim + endpoint name) | Y4, network list |
| Selection result | Clicking a suggestion triggered a third endpoint (`…/persuggest/v1/finalsuggest`) and then redirected to the Yango ID phone login. Nothing after that point was observed. | VERIFIED | Observed redirect to `passport.yango.com` |
| Place search provider | Search requests go to Yango's own `ya-authproxy.yango.com` and not to Google. The POI database behind it is not disclosed. | VERIFIED (host) / UNKNOWN (data source) | Network list |

## C. Routing

| Behaviour | Finding | Label |
|---|---|---|
| Route line between pickup and destination | Not observable without login. | UNKNOWN |
| Alternative routes | — | UNKNOWN |
| Distance / ETA presentation | — | UNKNOWN |
| Multi-stop | App Store: *"Just add a new stop in the app, and Yango will recalculate a new route for the driver."* | VERIFIED (claim) |
| Route sharing | "Route sharing: let loved ones see your trip progress in real time" (Y2). | VERIFIED (claim) |
| Routing engine | — | UNKNOWN. INFERENCE: Yandex-lineage in-house routing, but there is no public evidence. |

## D. Predefined locations

| Behaviour | Finding | Label |
|---|---|---|
| Airports, rail and transport hubs offered first | Seen in zero-suggest (Moscow airports and terminals). There is also a dedicated **Karachi KHI** landing page that tells users to "set KHI as your destination". | VERIFIED |
| Recent / saved places, "home" | Claimed (Smart destinations). The privacy notice lists order history (pick-up and destination points) "to enable the repeat order feature". | VERIFIED (claim) |
| Malls and landmarks | Karachi malls (Dolmen Mall Clifton, Dolmen Mall Tariq Road) are indexed as POIs with categories. | VERIFIED |
| Aliases / Urdu names | — | UNKNOWN |
| Place vs manual pin | — | UNKNOWN (needs a logged-in session) |

## E. What we still need from the product owner

To close the UNKNOWN rows without breaking the research rules, please supply **screen recordings from the Yango Android or iOS app in Karachi** covering:

1. Adjusting the pickup by dragging the map under a fixed pin, or by dragging the pin itself.
2. The screen after choosing a destination: route line, alternatives, ETA and price chips.
3. Adding a second stop and reordering it.
4. Saved places (Home/Work) and how "recent" places appear on an empty search.

## F. Lessons for CommuCircle (UX only, no copying of assets)

1. **Zero-query suggestions are the fastest path.** Show a short list of *the user's own* recent or saved points and verified hubs before they type.
2. **Rich suggestion rows**: name with the match highlighted, then category, then a short area line, then distance. This removes most wrong-place errors.
3. **Entrance / gate refinement** ("Add entrance No.") maps directly to Karachi realities like "Gate 6, Malir Cantt". CommuCircle should store this as a structured `pickupNote` and **not** fake it as a coordinate offset (see the audit in `COMMUCIRCLE_MAP_ARCHITECTURE.md` §1.4).
4. **Coverage gating**: explain early when a point is outside supported cities.
5. Yango is still a taxi product. CommuCircle copies the *search ergonomics* only, not the on-demand dispatch model.
