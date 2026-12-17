# Production deploy (VPS)

Domain: `commucircle.com` (web), `admin.commucircle.com` (admin).

## DNS (required)

Point Hostinger/VPS DNS (not dns-parking) A records to your **VPS IP**:

| Host | Type | Value |
|------|------|-------|
| `@` | A | VPS_IP |
| `www` | A | VPS_IP |
| `admin` | A | VPS_IP |

Nameservers must be your VPS/DNS panel nameservers — **not** `*.dns-parking.com`.

## Server

```bash
# as root on VPS
apt update && apt install -y docker.io docker-compose-v2 git
mkdir -p /opt/commucircle && cd /opt/commucircle
git clone https://github.com/FSMAZ/CommuCircle.git .
cp deploy/.env.production.example deploy/.env
# edit deploy/.env — set POSTGRES_PASSWORD, JWT_SECRET, ACME_EMAIL
cd deploy
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

HTTPS is automatic via Caddy (Let's Encrypt).

## Mobile API (laptop off)

The Android app calls **`https://commucircle.com`** for all `/v1/*` and `/realtime` traffic. It must never point at your laptop.

After code changes (notifications, auth, etc.):

```bash
cd /opt/commucircle
git pull
cd deploy
docker compose -f docker-compose.prod.yml --env-file .env up -d --build api web admin
```

Ensure `deploy/.env` includes:

```
FIREBASE_SERVICE_ACCOUNT_PATH=secrets/commu-circle-firebase-adminsdk-fbsvc-435ce6590a.json
```

Copy the Firebase Admin JSON into `services/api/secrets/` on the server (never commit).

**Push notifications (mobile app).** The Android app is built with Firebase project
`commucircle-2c9c5` (its `google-services.json`), while phone verification on the
website uses project `commu-circle`. FCM only accepts a project's own device tokens,
so push needs that project's key as well:

```
FIREBASE_MESSAGING_SERVICE_ACCOUNT_PATH=secrets/commucircle-2c9c5-firebase-adminsdk-fbsvc-8f7dd4578e.json
```

Copy that JSON into `services/api/secrets/` too. Without it, pushes to the app fail
with "SenderId mismatch" (phone verification keeps working either way).

**Migrations added for the mobile app** (run `prisma migrate deploy` as usual):

- `20261207210000_multiple_trips_per_day`: a Captain can run the same route more than once a day.
- `20261207230000_route_cell_index`: geographic route index for ride search. On first start
  the API backfills `route_cells` for existing routes in the background; search falls back to
  the old query until a route is indexed.

If you use **host nginx** (not Docker Caddy), reload after updating `deploy/nginx-commucircle.conf` so `/v1/` and `/realtime` proxy to `127.0.0.1:3011` (API).

Smoke test:

```bash
curl -s https://commucircle.com/v1/health
curl -s -o /dev/null -w "%{http_code}\n" https://commucircle.com/v1/me/notifications/unread-count
# Second line should be 401 (auth required), not 404
```

## Production safety (Phase 11)

**API entrypoint** (`deploy/api-entrypoint.sh`) runs only `prisma migrate deploy` — **never** seed or wipe.

| Operation | Safe in prod? | How |
|-----------|---------------|-----|
| `pnpm prisma:seed` / `ensure-admin.js` | Manual only | Requires `ADMIN_PASSWORD` in production; does **not** rotate password unless `ADMIN_SEED_ROTATE=true` |
| `pnpm db:wipe-users` | Blocked by default | Requires `DB_WIPE_CONFIRM=yes`; production also needs `DB_WIPE_ALLOW_PRODUCTION=yes` |
| Corridor promotion execute | Off by default | Set `CORRIDOR_PROMOTION_EXECUTE_ENABLED=true` only for controlled backfill |
| `OTP_DEV_FIXED` | **Never** | Blocked when `NODE_ENV=production` |

## Launch checklist

Calendar launch: **14 Sep 2026 00:00 Asia/Karachi (PKT, UTC+5)** — see `packages/domain/src/launch.ts`.

Before launch day:

1. Review pending migrations: `pnpm exec prisma migrate status` (in API container).
2. Set `COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true` only if admins need pre-launch product preview.
3. Run corridor promotion **dry-run** via admin API; do not enable execute unless backfill is approved.
4. Confirm `OTP_DEV_FIXED` is unset and `ADMIN_PASSWORD` is strong.
5. Smoke-test auth, onboarding, discovery, chat, and websocket subscribe after deploy.

On launch day (00:00 PKT): all users automatically enter post-launch mode; no deploy required unless you use `COMMUCIRCLE_LAUNCH_MODE=force_pre_launch` for emergency hold.

See `deploy/.env.production.example` for all documented environment variables.
