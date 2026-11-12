# Build OSRM graph from Pakistan OSM PBF (Windows).
$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$Data = Join-Path $Root "data"
$Pbf = Join-Path $Data "pakistan-260805.osm.pbf"
$Image = "ghcr.io/project-osrm/osrm-backend:latest"

if (-not (Test-Path $Pbf)) {
  throw "Missing PBF: $Pbf"
}

Write-Host ">> osrm-extract (long running)"
docker run --rm -t -v "${Data}:/data" $Image osrm-extract -p /opt/car.lua /data/pakistan-260805.osm.pbf

Write-Host ">> osrm-partition"
docker run --rm -t -v "${Data}:/data" $Image osrm-partition /data/pakistan-260805.osrm

Write-Host ">> osrm-customize"
docker run --rm -t -v "${Data}:/data" $Image osrm-customize /data/pakistan-260805.osrm

Write-Host "Done. Start OSRM: cd maps; docker compose up -d osrm"
