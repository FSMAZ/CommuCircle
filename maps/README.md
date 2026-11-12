# CommuCircle Maps Stack

Self-hosted mapping for Maps Lab (`http://localhost:3000/maps-lab`).

## Services

| Service | Port | Purpose |
|---------|------|---------|
| maps-postgis | 5434 | PostGIS place search |
| osrm | 5000 | Road routing |
| tiles | 8080 | Vector tiles (TileServer GL) |
| maps-api | 8000 | FastAPI (or run locally) |

## Quick start (API + UI without full OSRM build)

```bash
# Terminal 1 — PostGIS
cd maps
docker compose up -d maps-postgis

# Terminal 2 — Maps API (local, with fallback routing)
cd services/maps-api
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 3 — Web
pnpm --filter web dev
```

Open **http://localhost:3000/maps-lab**

Without OSRM, routing uses a straight-line fallback so the UI is testable immediately.

## Full Pakistan OSRM

```powershell
cd maps\scripts
.\prepare-osrm.ps1
cd ..
docker compose up -d osrm
```

## PostGIS import / tiles

```bash
./scripts/import-postgis.sh
./scripts/prepare-tiles.sh
docker compose up -d tiles
```

Then in `apps/web/.env.local`:

```
NEXT_PUBLIC_MAPS_TILES_URL=http://localhost:8080/styles/basic-preview/style.json
```
