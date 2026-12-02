# Connect Scheduling & Calendar Design

**Status:** Phase 7 foundation landed (create/share/respond/calendar APIs). Full ICS/Google Calendar still BLOCKED / NOT STARTED.

## Implemented APIs

- `POST/GET /v1/me/connect/schedules`
- `GET /v1/me/connect/schedules/calendar?from=&to=`
- `POST /:id/share` → chat message `type=schedule` with interactive metadata
- `POST shares/:id/respond` | `revoke`

## Principles

- Explicit share grants only; never expose private calendars by default.
- Schedule cards are first-class message `type=schedule` with metadata + optional ciphertext.
- Timezone stored as IANA; render converted on client.
- Conflict detection compares overlapping intervals among **authorized** shared windows only.

## Entities (planned)

`ScheduleShare`, `AvailabilityWindow`, `CalendarEvent`, `EventInvite`, `TimeProposal`, `ProposalVote`.

## ICS

Export authenticated ICS for events the user can see. Google Calendar OAuth is **BLOCKED** until client credentials exist.
