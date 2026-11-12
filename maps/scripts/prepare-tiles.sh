#!/usr/bin/env bash
# Generate vector tiles (MBTiles) from Pakistan PBF via Planetiler.
# Requires Java 21+ OR use the Planetiler docker image.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PBF="$ROOT/data/pakistan-260805.osm.pbf"
OUT_DIR="$ROOT/maps/tiles"
OUT="$OUT_DIR/pakistan.mbtiles"

mkdir -p "$OUT_DIR"

if [[ ! -f "$PBF" ]]; then
  echo "Missing PBF: $PBF"
  exit 1
fi

echo ">> Planetiler (long running)"
docker run --rm -t \
  -v "$ROOT/data:/data:ro" \
  -v "$OUT_DIR:/out" \
  ghcr.io/onthegomap/planetiler:latest \
  --osm-path=/data/pakistan-260805.osm.pbf \
  --output=/out/pakistan.mbtiles \
  --download

echo "Done. Start tileserver:"
echo "  cd maps && docker compose up -d tiles"
echo "Then set NEXT_PUBLIC_MAPS_TILES_URL=http://localhost:8080/styles/basic-preview/style.json"
