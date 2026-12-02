#!/bin/bash
set -euo pipefail

# Ensure CHAT_ENCRYPTION_KEY exists (optional AES) without printing value
if ! grep -q "^CHAT_ENCRYPTION_KEY=" /opt/commucircle/deploy/.env; then
  KEY=$(openssl rand -hex 32)
  echo "CHAT_ENCRYPTION_KEY=$KEY" >> /opt/commucircle/deploy/.env
  echo "ADDED_CHAT_KEY"
else
  echo "CHAT_KEY_PRESENT"
fi

CONF=/etc/nginx/sites-available/commucircle.conf
if grep -q "location /socket.io/" "$CONF"; then
  echo "NGINX_SOCKET_ALREADY"
else
  python3 - <<'PY'
from pathlib import Path
path = Path("/etc/nginx/sites-available/commucircle.conf")
text = path.read_text()
block = """
    location /v1/ {
        proxy_pass http://127.0.0.1:3011;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:3011;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:3011;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

"""
marker = "server_name commucircle.com www.commucircle.com;"
idx = text.find(marker)
if idx < 0:
    raise SystemExit("marker not found")
loc = text.find("    location / {", idx)
if loc < 0:
    raise SystemExit("location / not found")
text = text[:loc] + block + text[loc:]
path.write_text(text)
print("NGINX_PATCHED")
PY
  nginx -t
  systemctl reload nginx
  echo "NGINX_RELOADED"
fi

cd /opt/commucircle/deploy
docker compose -f docker-compose.prod.yml --env-file .env up -d api
sleep 8
curl -sS http://127.0.0.1:3011/v1/health
echo
docker compose -f docker-compose.prod.yml --env-file .env exec -T api pnpm exec prisma migrate status 2>&1 | tail -25
