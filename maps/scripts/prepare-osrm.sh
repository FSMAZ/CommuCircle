#!/usr/bin/env bash
# Build OSRM graph from Pakistan OSM PBF.
# First run can take a long time and needs plenty of RAM/disk.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DATA="$ROOT/data"
PBF="$DATA/pakistan-260805.osm.pbf"
IMAGE="ghcr.io/project-osrm/osrm-backend:latest"

if [[ ! -f "$PBF" ]]; then
  echo "Missing PBF: $PBF"
  exit 1
fi

echo ">> osrm-extract"
docker run --rm -t -v "$DATA:/data" "$IMAGE" \
  osrm-extract -p /opt/car.lua /data/pakistan-260805.osm.pbf

echo ">> osrm-partition"
docker run --rm -t -v "$DATA:/data" "$IMAGE" \
  osrm-partition /data/pakistan-260805.osrm

echo ">> osrm-customize"
docker run --rm -t -v "$DATA:/data" "$IMAGE" \
  osrm-customize /data/pakistan-260805.osrm

echo "Done. Start OSRM with:"
echo "  cd maps && docker compose up -d osrm"
