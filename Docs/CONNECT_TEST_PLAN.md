# Connect Test Plan

## Environments

- **Local:** Postgres docker `:5433`, API `:3001`, web `:3000`
- **Isolated test DB only** for destructive tests — never production
- Dummy accounts (create in Phase 11–12 seed): `test.captain1@commucircle.test`, etc.

## Matrix status codes

`PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `PARTIAL`

## Phase 1 cases

| ID | Case | Status |
|----|------|--------|
| M1 | Send text | NOT TESTED |
| M2 | Idempotent clientMessageId | NOT TESTED |
| M3 | Reply | NOT TESTED |
| M4 | Edit | NOT TESTED |
| M5 | Delete for everyone | NOT TESTED |
| M6 | Reaction add/remove | NOT TESTED |
| M7 | Unauthorized access rejected | NOT TESTED |
| M8 | Typing event ACL | NOT TESTED |
| R1 | `/socket.io` proxied (local rewrite) | NOT TESTED |
| REG1 | Ride chat openForRoute still works | NOT TESTED |

Update `CONNECT_TEST_RESULTS.md` with timestamps and evidence paths after execution.
