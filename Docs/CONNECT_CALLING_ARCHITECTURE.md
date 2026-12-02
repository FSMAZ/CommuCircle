# Connect Calling Architecture

**Status:** Phase 6 foundation landed. Signaling + call history APIs work. **Media plane BLOCKED** until LiveKit/TURN credentials + `livekit-server-sdk` token mint.

## Implemented

- Tables: `connect_calls`, `connect_call_participants`
- REST: `POST /v1/me/connect/calls/conversations/:id`, accept/reject/hangup, history
- Realtime: `call.incoming` / `call.accepted` / `call.ended`
- Response marks `livekit.blocked=true` when credentials missing (honest)

## Choice

**LiveKit SFU** + managed or self-hosted **TURN** (coturn or LiveKit Cloud TURN).

Do not assume LAN peer connectivity on Wi-Fi.

## Flows

1. REST: create call → room name + participant tokens.
2. Push: incoming call notification (no media secrets).
3. Client: LiveKit SDK join; mute/camera/reconnect handled by SDK + UI.
4. Persist: call history / missed calls in Postgres.

## Security

- Short-lived JWT tokens from API.
- Room ACL = conversation participants only.
- Permissions-Policy must allow `camera=(self) microphone=(self)` (updated in Phase 1 Next config).
