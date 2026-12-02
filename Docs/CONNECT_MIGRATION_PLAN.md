# CommuCircle Connect — Migration Plan

**Rule:** Additive only on production unless explicitly approved. Never wipe messages or accounts.

---

## Phase gates

| Gate | Requirement before next phase |
|------|-------------------------------|
| 0→1 | Audit + architecture docs merged |
| 1→2 | `/socket.io` proxied; ChatGateway removed; additive message columns + idempotent send; unit/integration green |
| 2→3 | Redis optional flag; presence/typing events; multi-node adapter tested locally |
| 3→4 | Indexes + partitioning design doc; unread query plan |
| 4→5 | Device tables + E2EE design review note (no fake “production E2EE” claim) |
| … | Each phase: tests + evidence update + no ride-chat regression |

---

## Schema migration strategy

1. **Additive columns** on `chat_messages` / `conversations` with defaults/nulls.
2. **New tables** for participants, reactions, devices, schedules, etc.
3. **Backfill jobs** (optional, online) for participant rows from rider/driver.
4. **Dual-read** period: code understands legacy + new shapes.
5. **Feature flags** default off in production until Phase 12 evidence.
6. Partitioning / physical sharding: separate change window + backup + approval.

### Proposed first migration (Phase 1)

```
ChatMessage:
  + clientMessageId String?  @map("client_message_id")
  + type            String   @default("text")  // text|system|...
  + replyToId       String?  @db.Uuid
  + editedAt        DateTime?
  + deletedAt       DateTime?
  + metadata        Json?
  + seq             BigInt?  // backfill later
  @@unique([conversationId, clientMessageId]) // where clientMessageId not null — via partial index SQL

Conversation:
  + kind            String   @default("direct")
  + archivedAt      DateTime?
  + title           String?
```

No drops. No rewrite of `body`.

---

## Edge / deploy migration

1. Add `location /socket.io` (nginx) and Caddy path `/socket.io*`.
2. Add Next rewrite `/socket.io/:path*` → API.
3. Deploy edge before relying on same-origin WS.
4. Health-check: Engine.IO handshake `GET /socket.io/?EIO=4&transport=polling`.

---

## Rollback

- Feature flags off → legacy chat paths only.
- Schema columns remain (safe); unused columns are inert.
- Edge proxy rollback: restore previous Caddy/nginx (WS may break same-origin again).
- Never `prisma migrate reset` on production.

---

## Production checklist (before any migrate deploy)

- [ ] Backup `pg_dump` completed and verified restore sample
- [ ] Migration SQL reviewed (no DROP/TRUNCATE)
- [ ] Staging apply + chat smoke test
- [ ] Explicit approval for production migrate
- [ ] Rollback notes attached to deploy ticket
