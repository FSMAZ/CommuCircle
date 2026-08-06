# 08 — Database Standards

## Mandate

Design for millions of users and habitual daily reads.  
Keep schemas clean. Normalize correctly. Document everything that future you will need at 3 a.m.

---

## Design Principles

1. **Relational first** for core trust entities (users, routes, memberships, requests, reports).
2. **Normalize** to remove update anomalies; **selectively denormalize** only with measured read needs + ADR.
3. **Explicit constraints** beat application-only validation.
4. **Indexes follow queries**, not guesses — but ship indexes for known hot paths.
5. **Soft deletes** only when audit/safety requires; otherwise hard delete with retention policy.
6. **PII minimization** in primary tables; separate sensitive stores when warranted.

---

## Naming

| Object | Rule | Example |
|--------|------|---------|
| Tables | plural `snake_case` | `commute_routes` |
| Columns | `snake_case` | `user_id` |
| PK | `id` | ULID/UUID |
| FK | `<table_singular>_id` | `circle_id` |
| Timestamps | `created_at`, `updated_at` | timestamptz |
| Booleans | `is_` / `has_` | `is_verified` |
| Enums | check constraint or enum type | `request_status` |
| Indexes | `idx_<table>_<cols>` | `idx_routes_user_id` |
| Unique | `uq_<table>_<cols>` | `uq_memberships_circle_user` |

---

## Documentation Requirements (Non-Negotiable)

Every schema change MUST document:

1. **Relationships** (cardinality, owning side)
2. **Constraints** (PK/FK/unique/check/nullability)
3. **Indexes** (purpose + query)
4. **Naming** rationale for non-obvious fields
5. **Migrations** (expand/contract plan)
6. **Backups** impact (large locks? long running?)
7. **Scalability strategy** (partitioning candidates, archival)

Place docs in feature `data-model.md` and keep ER notes current.

---

## Core Entity Guidance (Conceptual)

| Entity | Notes |
|--------|-------|
| User | Identity anchor; minimal PII |
| Profile | Public/semi-public presentation |
| Route | Recurring commute pattern (not a one-off trip listing marketplace) |
| Circle | Trust-bound group around shared routes/context |
| Membership | User↔Circle with role + status |
| MatchRequest | Peer request with explicit states |
| Conversation/Message | Request-scoped or circle-scoped; retain policies apply |
| TrustSignal | Verification/reputation facts that are explainable |
| SafetyReport | High integrity, append-leaning, restricted access |
| AuditEvent | Security/compliance trail |

Exact schema evolves via specs/ADRs — Constitution owns qualities, not freezing every column.

---

## Constraints & Integrity

- FK cascades chosen deliberately; prefer restrict on trust objects.
- Status fields use enums + documented transitions.
- Never store money as float; use integer minor units if payments appear later.
- Coordinates: typed carefully; avoid excessive precision leakage in APIs.
- Unique membership pairs; prevent duplicate active requests via constraints where possible.

---

## Indexing Rules

- Index FKs used in joins.
- Composite indexes match left-prefix query patterns.
- Partial indexes for hot “active” subsets.
- Measure write amplification; don’t index every column.
- Review unused indexes quarterly at scale.

---

## Migrations

### Expand / Contract

1. Expand (add nullable/new table)
2. Dual-write / backfill
3. Switch reads
4. Contract (remove old)

### Rules

- Migrations MUST be backwards compatible with currently deployed app versions during rollout.
- No destructive migration without backup + restore drill note.
- Long locks forbidden on large tables during peak commute hours; use batched backfills.
- Migration files immutable after merge.

---

## Backups & Recovery

- Automated backups with tested restore (document RPO/RTO targets in infra).
- Point-in-time recovery preferred for primary store.
- Safety/audit tables require stronger retention — product legal policy may lengthen RPO needs.
- Backup data is sensitive; access audited.

---

## Scalability Strategy

| Stage | Approach |
|-------|----------|
| Early | Single primary DB, vertical scale, clean indexes |
| Growth | Read replicas for read-heavy paths |
| Hot partitions | Time/archival for messages & logs |
| Multi-tenant extremes | Only if data model proves need (ADR) |

Design queries for:

- Millions of users
- Habitual daily peak (morning/evening commute)
- High read:route/profile; moderate write:requests/messages

**Never** prematurely shard. **Never** ignore slow queries until “later.”

---

## Data Retention

- Define retention per table class (messages, location breadcrumbs, OTP, logs).
- Location history: minimize; prefer ephemeral processing over permanent trails.
- Deletion/export requests must be operable (privacy — see security doc).

---

## Database DO / DON'T

**DO**

- Document ERD + invariants.
- Use transactions for multi-table writes.
- Prefer idempotent upserts for retries.

**DON'T**

- Don’t store passwords plaintext or reversible.
- Don’t log full row PII.
- Don’t use JSON blobs as an excuse for no schema on critical trust fields.
- Don’t over-engineer microservices per table.
