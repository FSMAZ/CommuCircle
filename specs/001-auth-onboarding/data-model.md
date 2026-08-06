# Data Model: Epic 01 — Authentication & Onboarding

**Branch**: `001-auth-onboarding`  
**Date**: 2026-08-03  
**Database**: PostgreSQL 16  
**Related**: [spec.md](./spec.md) · [plan.md](./plan.md)

---

## Entity Relationship (Logical)

```text
accounts 1──1 profiles
accounts 1──* consent_acknowledgements
accounts 1──* verification_challenges
accounts 1──* sessions
sessions  1──* refresh_tokens   (rotation chain; family_id shared)
accounts 1──* trusted_devices
sessions  *──0..1 trusted_devices
accounts 1──* security_events
```

---

## Tables

### `accounts`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid/ulid | PK | Opaque public id |
| email | citext | UNIQUE NOT NULL | Case-insensitive |
| password_hash | text | NOT NULL | Argon2id |
| email_verified_at | timestamptz | NULL | Set on verify |
| phone_e164 | text | UNIQUE NULL | E.164; null until set |
| phone_verified_at | timestamptz | NULL | |
| onboarding_state | text | NOT NULL CHECK | `started` \| `email_verified` \| `phone_verified` \| `completed` |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

**Relationships**: Root identity.  
**Indexes**: `uq_accounts_email`; `uq_accounts_phone_e164` (unique where not null — partial unique index); `idx_accounts_onboarding_state` (ops only).

**State transitions**:
- register → `started`
- email verified → `email_verified` (only from `started`)
- phone verified → `phone_verified` (only from `email_verified`)
- consents+complete → `completed` (only from `phone_verified`)

---

### `profiles`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| account_id | uuid | PK, FK accounts ON DELETE CASCADE | |
| display_name | text | NOT NULL CHECK length 2–40 | |
| created_at | timestamptz | NOT NULL | |
| updated_at | timestamptz | NOT NULL | |

---

### `consent_acknowledgements`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | |
| account_id | uuid | FK accounts | |
| consent_code | text | NOT NULL | e.g. `terms`, `privacy` |
| consent_version | text | NOT NULL | e.g. `v1` |
| accepted_at | timestamptz | NOT NULL | |
| UNIQUE(account_id, consent_code, consent_version) | | | |

---

### `verification_challenges`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | |
| account_id | uuid | FK accounts | |
| purpose | text | NOT NULL CHECK | `email_verify` \| `phone_verify` \| `password_reset` |
| destination | text | NOT NULL | email or e164 |
| code_hash | text | NOT NULL | hash of OTP/link secret |
| attempts | int | NOT NULL DEFAULT 0 | |
| max_attempts | int | NOT NULL DEFAULT 5 | |
| expires_at | timestamptz | NOT NULL | +10 minutes |
| consumed_at | timestamptz | NULL | |
| created_at | timestamptz | NOT NULL | |
| replaced_by | uuid | NULL FK self | on resend |

**Indexes**: `(account_id, purpose)` where `consumed_at IS NULL`; `(destination, purpose)` for rate diagnostics.

**Rules**: Resend invalidates prior unused challenge (set consumed/replaced). Password reset challenges may exist without authenticated session.

---

### `sessions`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | JWT `sid` |
| account_id | uuid | FK accounts | |
| family_id | uuid | NOT NULL | refresh family |
| remember_me | boolean | NOT NULL | lifetime policy |
| device_id | uuid | NULL FK trusted_devices | optional bind |
| user_agent | text | NULL | truncated |
| ip_hash | text | NULL | privacy-preserving hash |
| revoked_at | timestamptz | NULL | |
| created_at | timestamptz | NOT NULL | |
| last_seen_at | timestamptz | NOT NULL | |

**Indexes**: `idx_sessions_account_id`; `idx_sessions_family_id`.

---

### `refresh_tokens`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | |
| session_id | uuid | FK sessions | |
| family_id | uuid | NOT NULL | denorm for revoke |
| token_hash | text | UNIQUE NOT NULL | |
| expires_at | timestamptz | NOT NULL | 24h or 30d |
| rotated_at | timestamptz | NULL | set when superseded |
| revoked_at | timestamptz | NULL | |
| created_at | timestamptz | NOT NULL | |
| replaced_by | uuid | NULL | next token id |

**Replay rule**: Presenting a token that is already `rotated_at IS NOT NULL` → revoke all tokens/sessions with same `family_id`.

---

### `trusted_devices`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | |
| account_id | uuid | FK accounts | |
| label | text | NOT NULL | human readable |
| device_fingerprint_hash | text | NOT NULL | client-assisted + server salt |
| trusted_at | timestamptz | NOT NULL | |
| last_active_at | timestamptz | NOT NULL | |
| revoked_at | timestamptz | NULL | |
| UNIQUE(account_id, device_fingerprint_hash) WHERE revoked_at IS NULL | | | |

---

### `security_events`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| id | uuid | PK | |
| account_id | uuid | NULL FK | null if unknown |
| event_code | text | NOT NULL | e.g. `login_failed`, `refresh_reuse` |
| metadata | jsonb | NOT NULL DEFAULT {} | scrubbed |
| request_id | text | NULL | |
| created_at | timestamptz | NOT NULL | |

**Indexes**: `(account_id, created_at DESC)`.  
**Retention**: ≥ 180 days (policy); no OTP/password/token contents.

---

### `outbox_messages` (optional but recommended)

Reliable email/SMS dispatch: `id`, `channel`, `payload`, `status`, `attempts`, `available_at`, `created_at`.

---

## Validation Rules (DB + Domain)

| Rule | Enforcement |
|------|-------------|
| Email unique | DB unique + citext |
| Phone unique when set | Partial unique index |
| Display name length | CHECK + Zod |
| Onboarding transitions | Service layer state machine |
| OTP attempts | challenges.attempts vs max |
| Refresh expiry | expires_at check in service |

---

## Naming Conventions

Per Constitution: plural `snake_case` tables; `snake_case` columns; `idx_` / `uq_` prefixes; `created_at` / `updated_at`.

---

## Migrations

| Step | Action |
|------|--------|
| M001 | Create extensions (`citext`, `pgcrypto` if needed) |
| M002 | Create accounts + profiles |
| M003 | Create consents + challenges |
| M004 | Create sessions + refresh_tokens |
| M005 | Create trusted_devices + security_events |
| M006 | Create outbox_messages |
| M007 | Seed consent catalog versions (reference table optional) |

**Rollback**: Down migrations only for unreleased envs; prod uses expand/contract forward fixes.

---

## Backups & Scalability

- **Backups**: Managed automated backups + PITR; monthly restore drill.  
- **RPO/RTO targets (prod)**: RPO 5m · RTO 60m initial.  
- **Scale**: Vertical first; read replica when `/me` and auth reads dominate; archive old `security_events` and expired challenges; sessions table growth monitored.  
- **Never**: Shard accounts in Epic 01.

---

## Privacy Notes

- Store phone as E.164 only.  
- Hash IPs at rest if stored.  
- Soft-delete not required for Epic 01 accounts (hard delete/export epic later).  
- Challenges retain hashed codes only.
