# CommuCircle Connect — Repository Audit (Phase 0)

**Date:** 2026-11-27  
**Scope:** Full communication stack (`apps/web`, `services/api`, `deploy`, Prisma)  
**Constraint:** Preserve production accounts, ride requests, conversations, auth, and trip lifecycle. No destructive migrations without explicit approval.

---

## 1. Current architecture

| Layer | Technology | Notes |
|-------|------------|--------|
| Web | Next.js App Router + React + TypeScript | Same-origin API via rewrites when `NEXT_PUBLIC_API_BASE_URL` is empty |
| Admin | Next.js (`apps/admin`) | Separate host `admin.commucircle.com` |
| API | NestJS on `:3001` | Modular monolith |
| DB | PostgreSQL 16 + Prisma | Single primary; no Redis in compose |
| Realtime | Socket.IO namespace `/realtime` | Engine.IO default path `/socket.io/` |
| Push | FCM via Firebase Admin | `notifications/fcm-delivery.service.ts` |
| Edge | Caddy (compose) / nginx (VPS direct) | Proxies `/v1`, `/realtime*`, `/uploads` |
| Maps / trips | MapLibre + trip tracking modules | Live lat/lng on `CommuteTrip` |

### Chat data model (production)

```
Conversation
  id, rideRequestId?, riderAccountId, driverAccountId
  riderLastReadAt, driverLastReadAt
  → strictly 1:1 Captain/Circler (or route-contact) pair

ChatMessage
  id, conversationId, senderAccountId, body (Text), createdAt
  @@index([conversationId, createdAt])
```

There is **no** participant table, group model, message type, reply/edit/reaction/attachment/poll/schedule/call entity.

### Working chat API (`/v1/me/chat/...`)

| Method | Path | Behavior |
|--------|------|----------|
| GET | `conversations` | List for account |
| POST | `routes/:routeId/conversation` | Open/create for DailyRoute **or** CommuteRoute |
| POST | `requests/:requestId/conversation` | Seat-request thread |
| GET | `conversations/:id/messages` | Cursor/pagination by createdAt |
| POST | `conversations/:id/messages` | Send text |
| POST | `conversations/:id/read` | Update last-read + emit `chat.read` |

Access policy (`chat-access-policy.ts`): chat only while seat request is `pending` or `accepted` (plus route-contact path). Blocks integration exists via `BlocksService` on realtime subscribe.

### Realtime

- Gateway: `RealtimeGateway` — JWT auth, auto-join `user:{accountId}`, `subscribe`/`unsubscribe` with channel authorization.
- Events: `message.created`, `chat.read`, booking/trip/location/fare/notification events (`realtime.publisher.ts`).
- Client: `io(`${API}/realtime`)` in `use-realtime-subscription.ts` (default Socket.IO path `/socket.io/`).
- Publisher is **in-process only** — `isUserInRoom` reads local adapter rooms (breaks across multiple API nodes).

### Encryption today

`CHAT_ENCRYPTION_KEY` → AES-256-GCM **at-rest server-side** (`chat-crypto.ts`).  
Not E2EE. Server can decrypt. Key unset → plaintext storage. Prefix `cc1:`.

### Dead / dangerous code

`ChatGateway` (`namespace: /chat`) accepts `accountId` from the client with **no JWT**.  
**Not registered** in `ChatModule` (providers: ChatService only). Must remain unregistered or be deleted before any accidental wiring.

---

## 2. Existing features (communication-related)

| Feature | Status |
|---------|--------|
| 1:1 ride / route chat | Working (REST + WS emit) |
| Read receipts (conversation-level last-read) | Working |
| Realtime message delivery | Intended; **proxy gap** (see §5) |
| Typing / presence / last seen | Missing |
| Edit / delete / reply / react / forward / pin | Missing |
| Groups | Missing (schema is dyadic) |
| Media / voice notes | Missing (uploads module exists for other assets) |
| Voice/video calls | Missing |
| Schedule / calendar sharing | Missing |
| Tasks / polls / events | Missing |
| Live location in chat | Missing (trip live lat/lng exists separately) |
| E2EE | Missing (server AES only) |
| Offline sync / drafts | Missing |
| Multi-device message sync beyond REST refetch | Partial (listMessages only) |

---

## 3. Existing limitations

1. **Conversation model is 1:1 only** — cannot host groups, multi-party schedules, or group calls without a new participant model (additive).
2. **Messages are text-only** — no type, metadata JSON, replyTo, editedAt, deletedAt, clientId (idempotency).
3. **No Redis** — no distributed Socket.IO adapter, no presence store, no rate-limit bucket shared across nodes.
4. **Single API process assumption** — publisher + room membership are local.
5. **Unread** is derived from last-read timestamps, not per-message delivery/read rows.
6. **Chat gated by ride status** — fine for product today; Connect needs conversation-level privacy that does not break ride rules.
7. **Web Permissions-Policy** in `next.config.ts`: `camera=(), microphone=()` — will **block** WebRTC until relaxed for Connect call routes.
8. **Next rewrites** proxy `/v1` and `/uploads` only — not `/socket.io`.

---

## 4. Technical debt

| Item | Risk | Action |
|------|------|--------|
| Unregistered insecure `ChatGateway` | High if ever imported | Delete or quarantine behind never-on flag |
| Caddy/nginx `/realtime*` without `/socket.io` | High — WS handshake fails on same-origin | Proxy `/socket.io*` to API |
| Next missing `/socket.io` rewrite | High in local/same-origin | Add rewrite |
| Server-side chat AES marketed as “encryption” | Medium — false E2EE expectation | Document as at-rest only; plan real E2EE |
| No message `clientMessageId` | Medium — duplicate sends on retry | Add idempotency key |
| No outbox / durable events | Medium — lost emits on crash after DB commit | Transactional outbox |
| Monolith growth without module boundaries | Medium | Nest modules + clear contracts first |
| Permissions-Policy blocks AV | High for calling phase | Scope camera/mic to call paths |

---

## 5. Database bottlenecks (projected to 1M users)

Current indexes are adequate for **low volume 1:1**:

- `ChatMessage(conversationId, createdAt)` — good for history pagination.
- Conversation indexes on rider/driver — good for inbox list.

Gaps for Connect / 1M:

| Gap | Impact |
|-----|--------|
| No partitioning on `chat_messages` | Table bloat; vacuum/index pressure |
| No `client_message_id` unique per sender | Duplicate rows under retries |
| No soft-delete / edit columns | Destructive deletes or silent overwrites |
| Full-text search on `body` | Seq scans if encrypted at-rest; E2EE needs client search indexes |
| Hot conversations | Single-row conversation updates for last-read → contention |
| Future group fan-out | N recipient writes without outbox/queues |

**Decision:** Design partitioning + shard directory **now**; activate physical sharding only after measured evidence (see `CONNECT_DATABASE_SCALING.md`).

---

## 6. Realtime bottlenecks

| Bottleneck | Evidence |
|------------|----------|
| Engine.IO path not proxied | Client uses `/socket.io/`; edge only matches `/realtime*` |
| No Redis adapter | Horizontal WS scale impossible without sticky sessions + lost cross-node emit |
| In-memory `isUserInRoom` | Wrong under multi-instance (suppresses FCM incorrectly or never) |
| No sequence numbers / dedupe | Reconnect duplicates / gaps |
| No backpressure | Large groups can overwhelm a node |
| Polling fallback only in client comments | Not a durable offline store |

---

## 7. Security gaps

1. Dead `ChatGateway` spoofable `accountId` (if registered).
2. At-rest key is a **server** secret — admin/backdoor-capable by design of current crypto.
3. Message bodies may appear in FCM if notification service includes plaintext (must never for E2EE).
4. No device identity / key bundle tables.
5. Attachment pipeline not E2EE; uploads are conventional.
6. Location on trips is authorized for participants, but chat live-share APIs do not exist yet (must not leak via new endpoints).
7. CORS `origin: true` on RealtimeGateway — permissive; tighten for production hosts list.

---

## 8. Scalability limitations (1M users)

Rough order-of-magnitude (planning, **not measured**):

- 1M MAU messaging ≠ 1M concurrent WS. Target design: **50k–200k concurrent** connections peak with room to grow.
- Single Nest + single Postgres cannot hold that without: connection pooling (PgBouncer), read replicas, Redis, partitioned messages, multi-node WS, media offload to S3, SFU for media.
- Compose today: `postgres` + `api` + `web` (+ geo optional). **No Redis, no Kafka, no LiveKit, no S3.**

---

## 9. Proposed architecture (modular monolith → extract)

Keep NestJS modular monolith initially. Extract only when metrics justify.

```
[Clients: Web / future mobile]
        |  HTTPS + WSS
[Edge: Caddy/nginx]
  /v1 → API    /socket.io → API    /uploads → API|Media
        |
[API Gateway surface — Nest controllers]
  Messaging | Conversations | Presence | Devices/E2EE
  Media     | Calling tokens | Location share
  Scheduling| Calendar | Tasks | Polls | Events
  Notifications (FCM, quiet hours)
        |
[Postgres primary] ← PgBouncer
[Redis] — Socket.IO adapter, presence, rate limits, ephemeral call state
[Object storage S3-compatible] — encrypted blobs
[Workers] — outbox, FCM retries, retention
[LiveKit SFU + TURN] — media plane (Phase 6)
```

Feature flags gate every Connect surface so ride chat remains stable.

---

## 10. Migration risks

| Risk | Mitigation |
|------|------------|
| Breaking `Conversation` rider/driver columns | Keep columns; add `ConversationParticipant` / `kind` additively; dual-read |
| Encrypting existing bodies with E2EE | Never rewrite production plaintext into opaque ciphertext without client migration; dual-path |
| Partitioning `chat_messages` | New parent/child or pg_partman on new installs; migrate with downtime plan + approval |
| Proxy change for `/socket.io` | Low risk; deploy with health check |
| Relaxing Permissions-Policy | Scope to `/dashboard` or call routes only |
| Registering ChatGateway by mistake | Delete file in Phase 1 |

**Never:** wipe DB, truncate messages, force-push destructive Prisma migrate reset on production.

---

## 11. Implementation priorities

| Priority | Work | Phase |
|----------|------|-------|
| P0 | Fix `/socket.io` proxy (Caddy, nginx, Next rewrite); quarantine/delete `ChatGateway` | 1 |
| P0 | Additive message columns: `clientMessageId`, `type`, `replyToId`, `editedAt`, `deletedAt`, `metadata` | 1 |
| P0 | Idempotent send + tests | 1 |
| P1 | Redis + Socket.IO adapter + presence/typing events | 2 |
| P1 | Indexes + unread counters + outbox sketch | 3 |
| P2 | Device identity + Signal-path E2EE for 1:1 (reviewed) | 4 |
| P2 | Media pipeline S3 + client encrypt | 5 |
| P2 | LiveKit + TURN calling | 6 |
| P2 | Schedule cards + calendar | 7 |
| P3 | Tasks, polls, events, groups | 8 |
| P3 | Live location share (privacy) | 9 |
| P3 | Offline queue + safe push payloads | 10 |
| P4 | Load/security tests + evidence pack | 11–12 |

---

## 12. Audit conclusions

1. Ride/route **1:1 chat + read receipts** are real and must be preserved.
2. Connect is a **greenfield product layer** on a dyadic schema — not a UI skin.
3. Highest immediate production defect for realtime at scale/same-origin: **missing `/socket.io` proxy**.
4. Highest security debt: **insecure unused ChatGateway** + **server AES ≠ E2EE**.
5. Path to 1M: modular Nest + Redis + partitioned messages + S3 + SFU; **no premature physical sharding**.

Evidence folders prepared under `Docs/communication-evidence/{screenshots,reports,api,database,realtime,performance,security}/`.

Next documents: `CONNECT_ARCHITECTURE.md`, `CONNECT_FEATURE_MATRIX.md`, `CONNECT_MIGRATION_PLAN.md`.
