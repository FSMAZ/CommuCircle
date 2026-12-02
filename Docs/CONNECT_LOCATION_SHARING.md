# Connect Location Sharing

**Status:** Design (Phase 9). Trip live lat/lng already exists for commute trips.

## Chat live share

- Ephemeral sessions with duration + hard expiry.
- Updates via realtime room; unauthorized subscribe rejected.
- Emergency share = shorter TTL + louder notify; still ACL-bound.
- Temporary links require signed token + rate limit; prefer in-app only for v1.

## Privacy

Never return another user’s coordinates without an active grant or trip participant role.
