#!/usr/bin/env bash
# Import Pakistan OSM PBF into PostGIS for place search.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PBF="$ROOT/data/pakistan-260805.osm.pbf"
PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5434}"
PGUSER="${PGUSER:-commucircle_maps}"
PGPASSWORD="${PGPASSWORD:-commucircle_maps}"
PGDATABASE="${PGDATABASE:-commucircle_maps}"

if [[ ! -f "$PBF" ]]; then
  echo "Missing PBF: $PBF"
  exit 1
fi

export PGPASSWORD

echo ">> osm2pgsql import (requires osm2pgsql installed locally or via docker)"
docker run --rm -t \
  --network host \
  -v "$ROOT/data:/data:ro" \
  iboates/osm2pgsql:latest \
  osm2pgsql \
    -H "$PGHOST" -P "$PGPORT" -U "$PGUSER" -d "$PGDATABASE" \
    --create --slim --hstore \
    --latlong \
    /data/pakistan-260805.osm.pbf

echo "Done. Search will use planet_osm_point."
