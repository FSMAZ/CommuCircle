#!/bin/sh
# Build a Pakistan car graph for the lab container in this directory.
# Not run by CI or by the production deploy. Do not point this at a public router.
#
# Source: Geofabrik's Pakistan extract (includes Karachi).
#   https://download.geofabrik.de/asia/pakistan-latest.osm.pbf
# Profile: OSRM car.lua shipped in the image. Algorithm: MLD.
#
# Update procedure (about monthly, when Geofabrik publishes a new extract):
#   1. Re-run this script. It re-downloads, extracts, partitions and customises.
#   2. Read DATA_VERSION from the data directory.
#   3. Set ROUTING_DATA_VERSION on the API to that value and restart the API.
#   4. Restart the osrm container so it loads the new graph.
# Cache keys include the version, so the API drops calculations from the old graph.
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")" && pwd)"
DATA_DIR="${DATA_DIR:-$ROOT/data}"
PBF_URL="${PBF_URL:-https://download.geofabrik.de/asia/pakistan-latest.osm.pbf}"
IMAGE="${OSRM_IMAGE:-osrm/osrm-backend:v5.27.1}"

mkdir -p "$DATA_DIR"
wget -O "$DATA_DIR/pakistan-latest.osm.pbf" "$PBF_URL"

docker run --rm -v "$DATA_DIR:/data" "$IMAGE" osrm-extract -p /opt/car.lua /data/pakistan-latest.osm.pbf
docker run --rm -v "$DATA_DIR:/data" "$IMAGE" osrm-partition /data/pakistan-latest.osrm
docker run --rm -v "$DATA_DIR:/data" "$IMAGE" osrm-customize /data/pakistan-latest.osrm

date -u +%Y-%m-%d > "$DATA_DIR/DATA_VERSION"
echo "ROUTING_DATA_VERSION=$(cat "$DATA_DIR/DATA_VERSION")"
