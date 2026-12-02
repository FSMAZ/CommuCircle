#!/bin/bash
set -euo pipefail
cd /opt/commucircle/deploy
# Ensure overlays mount exists after compose update
docker compose -f docker-compose.prod.yml --env-file .env up -d geo-postgis
sleep 2
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -v ON_ERROR_STOP=1 -f /overlays/malir_local_curation.sql
echo "== sample checks =="
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT name, category, confidence_level FROM geo.directory WHERE name IN ('Cantt Bazar','Askari 4 Masjid','Askari V Masjid','Four Dots (4 Dots) Market Area') ORDER BY name;"
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT alias, entity_id FROM geo.alternative_names WHERE id LIKE 'ALT-CUR-%' ORDER BY alias LIMIT 20;"
