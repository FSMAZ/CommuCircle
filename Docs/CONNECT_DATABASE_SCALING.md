# CommuCircle Connect — Database Scaling

**Status:** Design (Phase 3 activates measured steps)  
**Primary store:** PostgreSQL 16 via Prisma

---

## Current state

- Single primary in Docker Compose / VPS.
- `chat_messages` indexed by `(conversation_id, created_at)`.
- Phase 1 adds `seq`, idempotency partial unique, reactions table.
- No partitioning, no read replica, no PgBouncer in compose yet.

---

## Near-term (before 1M)

1. **PgBouncer** in transaction mode in front of API pods.
2. **Indexes:** keep `(conversation_id, created_at)`, `(conversation_id, seq)`; avoid unbounded `ILIKE` on encrypted bodies.
3. **Unread:** prefer participant cursors; avoid counting all messages per list.
4. **Outbox table** for durable realtime/FCM publish.
5. **Retention policy** for deleted message bodies and expired location shares.

## Partitioning plan

- Range-partition `chat_messages` by `created_at` (monthly) **or** hash by `conversation_id` for hot-shard isolation.
- Prefer **time range** first (ops simpler); re-evaluate hash when hot conversations dominate.
- Do **not** enable physical sharding until load tests show primary CPU/IO saturation with partitioning + replicas already in place.

## Sharding (later)

- Shard directory keyed by `conversation_id`.
- Sticky conversation → shard; cross-shard inbox via fan-in query or inbox projection table.
- Rebalancing: dual-write + cutover; never rewrite history casually.

## Redis

- Ephemeral only: presence, typing, rate limits, Socket.IO adapter.
- Not source of truth for messages.

## Consistency

- Message order: `seq` monotonic per conversation (counter on `conversations.message_seq`).
- Idempotent send via `(conversation_id, sender_account_id, client_message_id)`.
