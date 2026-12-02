# CommuCircle Connect — Target Architecture

**Status:** Phase 0 design (implementation phased)  
**Principle:** Modular NestJS first; extract services only with measured need. Preserve ride chat compatibility.

---

## 1. Design goals

- Horizontal scale of realtime and API independently.
- Deterministic message order **per conversation**.
- No single WS/API node as SPOF once Redis adapter + N replicas are live.
- E2EE for private content without admin decryption backdoor (server metadata only).
- Additive DB evolution; feature flags for staged rollout.
- Measurable SLOs before claiming capacity (see performance phase).

---

## 2. Logical services (Nest modules → future extract)

| # | Module | Responsibility | Initial home |
|---|--------|----------------|--------------|
| 1 | API surface | REST contracts, auth guards | Nest controllers |
| 2 | Realtime Gateway | Socket.IO `/realtime`, subscribe auth | `realtime/` |
| 3 | Messaging Engine | send/edit/delete/reply/react, idempotency | `chat/` → `connect/messaging/` |
| 4 | Conversation Service | inbox, archive, mute, block, group roles | `connect/conversations/` |
| 5 | Presence Service | online, last-seen policy, typing | Redis + gateway |
| 6 | Encryption/Device | identity keys, sessions, device revoke | `connect/crypto/` |
| 7 | Media Service | upload/validate/S3, encrypted blobs | `uploads/` + `connect/media/` |
| 8 | Calling Service | LiveKit tokens, call history | `connect/calling/` |
| 9 | Location Share | ephemeral live share + trip bridge | `connect/location/` + `trips/` |
| 10 | Scheduling | share cards, availability, votes | `connect/scheduling/` |
| 11 | Calendar | events, ICS, conflicts | `connect/calendar/` |
| 12 | Tasks | assign, status, reminders | `connect/tasks/` |
| 13 | Polls | create/vote/close, server validation | `connect/polls/` |
| 14 | Events/Meetups | group events from chat | `connect/events/` |
| 15 | Notifications | FCM/APNs, quiet hours, no plaintext E2EE | `notifications/` |
| 16 | Workers | outbox drain, retention, retries | Nest worker process |
| 17 | Observability | OTel, metrics, health | shared |

---

## 3. Data plane

```
Client ──REST──► API ──► Postgres (messages, conversations, ACL)
Client ──WSS───► Realtime Gateway ──Redis adapter──► other gateways
API ──outbox──► Workers ──► FCM / webhooks
Client ──media──► Media API ──► S3 (ciphertext)
Client ──WebRTC──► LiveKit SFU (+ TURN)
```

**Redis uses:** Socket.IO adapter, presence TTLs, typing ephemeral keys, rate limits, call ringing state.  
**Not** permanent message storage.

**Broker:** Start with transactional outbox + worker poll. Evaluate Kafka/RabbitMQ when outbox lag or fan-out volume justifies ops cost.

---

## 4. Conversation model evolution

**Keep** existing `conversations` rows and rider/driver columns for ride threads.

**Add (additive):**

- `kind`: `ride` | `direct` | `group` (default `ride`/`direct` for legacy)
- `ConversationParticipant` (accountId, role, mutedUntil, lastReadAt, joinedAt)
- Dual-write: for legacy rows, participants = {rider, driver}

Messages gain: `type`, `clientMessageId`, `replyToId`, `editedAt`, `deletedAt`, `deletedFor`, `metadata` (JSONB), `seq` (per-conversation monotonic).

---

## 5. Realtime contract

Namespace: `/realtime`  
Path: `/socket.io/` (must be edge-proxied)

| Event | Direction | Purpose |
|-------|-----------|---------|
| `subscribe` / `unsubscribe` | C→S | Room join with ACL |
| `message.created` | S→C | New message (ciphertext or plaintext legacy) |
| `message.updated` / `message.deleted` | S→C | Edit/delete |
| `chat.read` | S→C | Read cursor |
| `typing` | C↔S | Ephemeral |
| `presence` | S→C | Online / last seen (policy filtered) |
| `call.*` | both | Signaling bootstrap (tokens via REST) |

Sequence: each conversation message carries `seq`. Clients dedupe by `id` and `clientMessageId`.

---

## 6. Security architecture

- Auth: existing JWT access tokens on REST and WS handshake.
- Blocks: existing `AccountBlock` enforced on send/subscribe.
- E2EE: Signal (1:1) + MLS evaluation for groups; attachments encrypted client-side; server stores opaque blobs + metadata.
- Push: title/body generic when E2EE; data payload = conversationId only.
- No administrative decryption API.

---

## 7. Frontend composition (Connect UI)

Desktop: sidebar (filters/search) | thread (virtualized) | right rail (info/media/schedule).  
Mobile: stack navigation list → thread → sheets for media/calls/calendar.  
Optimistic UI with rollback on 4xx/5xx.  
Feature flags: `CONNECT_MESSAGING_V2`, `CONNECT_CALLS`, etc.

---

## 8. Deployment topology (target)

```
[lb] → web (N)
[lb] → api (N) + realtime on same process initially
       └ redis
       └ pgbouncer → postgres primary (+ replica later)
[lb] → livekit / turn
workers (1..N)
object storage
```

VPS today remains single-node compose until Redis + second API replica are provisioned (requires approval for infra cost).

---

## 9. Compatibility

Legacy clients continue to call existing `/v1/me/chat/*`.  
New Connect endpoints under `/v1/me/connect/*` or versioned extensions on chat routes behind flags.  
Ride `CHAT_LOCKED` rules remain for ride-kind conversations unless product changes with explicit approval.
