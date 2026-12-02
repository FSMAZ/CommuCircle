# Connect Deployment Runbook

## Pre-deploy

1. Backup Postgres (`pg_dump`).
2. Confirm migration is additive only.
3. Deploy edge proxy change for `/socket.io` **with** API.
4. Feature flags default off for unfinished Connect modules.

## Edge checklist

- Caddy: `/v1/* /socket.io* /realtime* /uploads/*` → api
- nginx: `location /socket.io/` with Upgrade headers
- Next: rewrite `/socket.io/:path*` → API

## Health

- `GET /v1/health` (or existing health route)
- `GET /socket.io/?EIO=4&transport=polling` → 200 with Engine.IO payload

## Rollback

- Revert app containers; leave additive columns.
- Do not drop Connect columns in emergency rollback.
