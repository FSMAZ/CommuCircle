# 07 — Backend Engineering & API Standards

## Mandate

The backend is the trust engine: correct authorization, durable records, predictable APIs, and boring reliability.

---

## Backend Architecture

- Prefer a **modular monolith** until scale or team boundaries demand extraction (ADR required).
- Organize by domain: Identity, Profiles, Routes, Matching, Circles, Messaging, Safety, Notifications, Audit.
- Domain invariants live in server code — never trust the client.
- Side effects (email, push, SMS) via outbox/queue patterns for reliability.
- Background jobs idempotent.

---

## API Standards

### Style

- External HTTP API: versioned REST (`/v1/...`) unless an ADR chooses RPC for internal edges.
- JSON request/response; UTF-8.
- Resource-oriented URLs; verbs in HTTP methods.

### Conventions

| Topic | Rule |
|-------|------|
| Versioning | URL prefix `/v1`; breaking changes → `/v2` |
| IDs | Opaque string IDs (ULID/UUID); never sequential public IDs for people |
| Pagination | Cursor-based for lists that can grow |
| Filtering | Explicit allowlisted query params |
| Sorting | Allowlisted fields only |
| Timestamps | ISO-8601 UTC |
| Errors | Structured error object |

### Error Shape

```json
{
  "error": {
    "code": "MATCH_NOT_ELIGIBLE",
    "message": "You can only request matches on routes you share.",
    "details": {},
    "request_id": "…"
  }
}
```

- `message` is user-safe.
- `code` is stable for clients.
- `request_id` correlates logs.

### HTTP Status

Use correctly: 200/201/204, 400 validation, 401 unauthenticated, 403 forbidden, 404, 409 conflict, 422 semantic validation when needed, 429, 5xx.

### Idempotency

- Mutations that create requests/payments/notifications MUST accept `Idempotency-Key` where duplicates hurt.
- Replays return the original result.

### Compatibility

- Additive changes preferred.
- Field removal = breaking.
- Clients MUST ignore unknown fields; servers MUST NOT delete fields silently without versioning.

### Rate Limiting

- Per user + per IP policies.
- Stricter on auth, OTP, search, and messaging.
- Return `Retry-After` on 429.

---

## AuthN / AuthZ (Server Duties)

Full policy in [`09-security.md`](./09-security.md).

- Every endpoint declares auth requirement.
- Authorization checks resource ownership/membership + trust gates.
- Never rely on hidden client fields for identity.
- Admin capabilities are separate and audited.

---

## Validation

- Validate at the edge (schema) and enforce invariants in domain services.
- Normalize phone/email carefully; store canonical forms.
- Reject unknown fields on sensitive endpoints.

---

## Messaging & Realtime

- Delivery at least once with idempotent consumers.
- Preserve message order per conversation where practical.
- Safety reports bypass “nice to have” queues — prioritize.

---

## Backend Performance

| Class | p95 target (ex-network) |
|-------|-------------------------|
| Read profile/route | < 100ms |
| Create match request | < 200ms |
| Feed/list circle | < 200ms |
| Search | < 300ms |

N+1 queries forbidden in hot paths. Explain analyze before shipping new list endpoints.

---

## Backend DO / DON'T

**DO**

- Fail closed on permission uncertainty.
- Log security-relevant events.
- Use transactions for multi-row invariants.
- Document API contracts in `specs/.../contracts`.

**DON'T**

- Don’t expose internal exception messages.
- Don’t perform unbounded list queries.
- Don’t write business logic only in DB triggers unless justified.
- Don’t couple modules through deep shared mutable state.
