# Map Reverse Engineering — Bykea

**Date of observation**: 2026-11-10
**Method**: Public sources only:

- the Google Play listing for `com.bykea.pk`, including its official description, its official promotional screenshots and public user reviews
- an attempted visit to bykea.com

**Limitation**: `www.bykea.com` returned HTTP 403 with a **Cloudflare "Performing security verification"** challenge. By rule we did **not** try to pass or bypass it. Bykea has no public web booking flow that we could find, so every in-app behaviour below comes from Bykea's own marketing screenshots and text. Marketing screenshots can be idealised mock-ups, so "VERIFIED" here means "shown by Bykea itself", not "observed live".

Labels: **VERIFIED**, **INFERENCE**, **UNKNOWN** (same meaning as in the Yango doc).

---

## 0. Sources

| # | Source |
|---|---|
| B1 | https://play.google.com/store/apps/details?id=com.bykea.pk&hl=en (description, data-safety block, reviews) |
| B2 | Play listing screenshot "Bike, Car Aur Rickshaw Rides": https://play-lh.googleusercontent.com/cwfDYDuOCKBIc5aBU9i1x6jrrXbk8qG4S-Ya4u1iMKRVHG3XEMLtLhvDciafa-Gf_QsOqFYTjK2rqDheOKkC=w1100 |
| B3 | Play listing screenshot "Apki Marzi Ka Kiraya": https://play-lh.googleusercontent.com/0Qllzzsjzsz0Npbf9Z4ukZHjPY3RrDpX1LxK460IMHLF3JqDJSgdfwXjcW-5g-Ge0j5tKc-gAlj-KTbsgFMr-A=w1100 |
| B4 | Play listing screenshot "Delivery Asani Se": https://play-lh.googleusercontent.com/8TtDS2iuSu6NUuprnXf1_jzkL_F1xk2mSYbV1UXFNSco_lez5fea-w-ygCO5n8P2kZuDO_zURVg-TTjpeC_O3Q=w1100 |
| B5 | Play listing screenshot "Select Karen Best Offer" (driver offers list): https://play-lh.googleusercontent.com/-gs6UAb4RnxjTEQLsZHa7M77y6eJh5XwMMCvXAQRzbjUEneVbfoq2MmDou_cWZXPjslQC2Y96BoJSa01pR_FTA=w1100 |
| B6 | https://www.bykea.com — blocked by a Cloudflare challenge (not bypassed) |

---

## A. Map interface

| Behaviour | Finding | Label | Evidence |
|---|---|---|---|
| Map rendering | Full-screen map with a floating address card at the top and a bottom sheet for vehicle class and fare. | VERIFIED | B2, B3 |
| Map provider | A **"Google" wordmark** sits bottom-left on the ride map and on the delivery map, and the base-map styling (POI icons, road labels, "Defence Housing Authority" label) matches Google basemaps. | VERIFIED (watermark visible in Bykea's own screenshots) | B2/B3 zoom; B4 |
| Implied SDK | Google Maps SDK for Android/iOS. | INFERENCE (strong; the watermark is required by the Google SDK) |
| Current-location button | A crosshair button on the bottom-right of the map. | VERIFIED | B2 |
| Nearby vehicles | Car icons are drawn around the pickup ("See available driver partners on the map near the pickup location"). | VERIFIED | B1 text, B2 |
| Zoom / pan behaviour | — | UNKNOWN |

## B. Pickup point selection and pin adjustment

| Behaviour | Finding | Label | Evidence |
|---|---|---|---|
| Fixed centre pin | The delivery flow shows a **centre "Pick" pin** with an attached address bubble ("Store room no. 3, Ibrahim estate …") and a **pencil (edit) icon**, sitting over a moving map. This is the "move the map under the pin" pattern. | VERIFIED (shown) | B4 |
| Free-text address details | Below the map, "Pickup Details" collects **"Address Details"** as free text (building or shop) plus the sender's contact. | VERIFIED | B4 |
| Landmark-relative labels | The pickup label reads **"Near F 1 Jinnah …"**. The address is phrased relative to a nearby landmark, not as a postal address. | VERIFIED | B2/B3 |
| Snapping to roads / pickup points | — | UNKNOWN |
| Wrong-drop-off complaint | One public review (16 found it helpful, July 2026) reports that the drop-off was "automatically changed … to a different location", and Bykea replied asking for details. This is a single anecdote, but it shows how much **visible, user-confirmed location** matters. | VERIFIED (review exists) / UNKNOWN (cause) | B1 reviews |

## C. Destination selection, search and autocomplete

| Behaviour | Finding | Label |
|---|---|---|
| Destination field | The top card shows pickup (green dot) and drop-off (purple pin) rows with an **edit pencil**. | VERIFIED (B2) |
| Autocomplete UI | — | UNKNOWN (no search screen in the public screenshots) |
| Geocoding / places provider | — | UNKNOWN. INFERENCE (weak): Google Places, given the Google basemap, but Bykea could also run its own address database. There is no public evidence either way. |
| Nearby landmarks | Landmark-style labels ("Near F 1 Jinnah …") strongly suggest reverse-geocoding to the nearest landmark. | INFERENCE |
| Saved / predefined places | — | UNKNOWN |

## D. Route visualisation, distance and ETA

| Behaviour | Finding | Label | Evidence |
|---|---|---|---|
| Route line | A thick **green road-following polyline** from pickup to drop-off. | VERIFIED (shown) | B2/B3 |
| Pickup ETA | A **"2 min" bubble** on the pickup pin (the nearest driver's arrival). | VERIFIED | B2 |
| Trip distance / duration | Not shown in the public screenshots. | UNKNOWN |
| Multi-stop | Tooltip **"You can add more stops here"** next to an add-stop icon on the address card. | VERIFIED | B2/B3 |
| Alternative routes | None visible. | UNKNOWN |
| Fare negotiation | The bottom sheet shows the suggested fare with +/- ("Apki Marzi Ka Kiraya", meaning "fare of your choice"), and drivers send counter-offers (B5). | VERIFIED. **Not relevant to CommuCircle and must not be copied** (marketplace / bargaining dynamics; constitution §13). |

## E. Yango vs Bykea — differences

| Aspect | Yango | Bykea |
|---|---|---|
| Map engine | Own white-label maps JS API (`js.api.maps.yango.com`, Yandex-lineage, INFERENCE) | Google Maps (watermark VERIFIED in its own screenshots) |
| Public web booking | Yes (`/en_int/order/`, behind a login after destination pick) | None found; the website is behind a Cloudflare challenge |
| Address model | Structured POIs with category + hierarchical address + entrance number | Landmark-relative labels ("Near …") + free-text "Address Details" |
| Empty-search suggestions | Transport hubs + personalised history (VERIFIED) | UNKNOWN |
| Multi-stop | Yes (claim) | Yes (UI hint shown) |
| Pricing UX | Fixed price shown | Negotiated fare with driver counter-offers |

## F. What we still need from the product owner

Screen recordings from the **Bykea Android app in Karachi** showing:

1. The pickup screen while dragging the map, and whether the label updates to "Near X".
2. Typing a destination: what suggestions appear and whether landmarks or aliases ("Nipa", "Jail Chowrangi") resolve.
3. Adding and reordering a second stop.
4. The trip summary: whether distance or duration is shown.

## G. Lessons for CommuCircle

1. **Landmark-relative labels win in Pakistani cities.** Users trust "Near Nipa Chowrangi" more than a postal address. CommuCircle should label any pin by its **nearest verified catalogue place** ("Near Nipa Chowrangi · 150 m").
2. **Pin plus free-text note** is the pattern that fits informal addressing: a coordinate the user confirms on a map, plus a human note ("Gate 6, opposite Chase Up").
3. **Always show the confirmed point back to the user** before saving. The review above shows how damaging silent location changes are.
4. Reject bargaining and driver-offer UX entirely. It conflicts with peer-dignity and no-marketplace rules.
