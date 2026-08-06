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
