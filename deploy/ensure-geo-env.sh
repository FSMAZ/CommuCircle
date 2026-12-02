#!/bin/bash
# Ensures GEO_* vars exist in deploy/.env without printing secrets.
set -euo pipefail
ENV_FILE="${1:-/opt/commucircle/deploy/.env}"
if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE"
  exit 1
fi

ensure_line() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=" "$ENV_FILE"; then
    echo "${key}_PRESENT"
  else
    printf '%s=%s\n' "$key" "$value" >> "$ENV_FILE"
    echo "${key}_ADDED"
  fi
}

if ! grep -q "^GEO_POSTGRES_PASSWORD=" "$ENV_FILE"; then
  GEO_PASS="$(openssl rand -hex 24)"
  ensure_line "GEO_POSTGRES_USER" "commucircle_geo"
  ensure_line "GEO_POSTGRES_DB" "malir_cantt_askari"
  ensure_line "GEO_POSTGRES_PASSWORD" "$GEO_PASS"
  ensure_line "GEO_DATABASE_URL" "postgresql://commucircle_geo:${GEO_PASS}@geo-postgis:5432/malir_cantt_askari"
else
  # Password exists — make sure URL matches unless already set.
  ensure_line "GEO_POSTGRES_USER" "commucircle_geo"
  ensure_line "GEO_POSTGRES_DB" "malir_cantt_askari"
  if ! grep -q "^GEO_DATABASE_URL=" "$ENV_FILE"; then
    GEO_PASS="$(grep '^GEO_POSTGRES_PASSWORD=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
    USER="$(grep '^GEO_POSTGRES_USER=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
    DB="$(grep '^GEO_POSTGRES_DB=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
    printf 'GEO_DATABASE_URL=postgresql://%s:%s@geo-postgis:5432/%s\n' "$USER" "$GEO_PASS" "$DB" >> "$ENV_FILE"
    echo "GEO_DATABASE_URL_ADDED"
  else
    echo "GEO_DATABASE_URL_PRESENT"
  fi
fi
