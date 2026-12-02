#!/bin/bash
cd /opt/commucircle/deploy
PS="docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis psql -U commucircle_geo -d malir_cantt_askari"

echo "=== CP6 ==="
$PS -c "SELECT id, name, entity_type, latitude, longitude FROM geo.gates WHERE name ILIKE '%check post 6%' OR name ILIKE '%cp6%' OR id ILIKE '%CP6%';"

echo "=== roads matching Road 1-5 / Fouji / Multan ==="
$PS -c "SELECT id, name, name_is_generated, locator_label, road_class, category, confidence_level FROM geo.road_segments WHERE name ILIKE '%road 1%' OR name ILIKE '%road 2%' OR name ILIKE '%road 3%' OR name ILIKE '%road 4%' OR name ILIKE '%road 5%' OR name ILIKE '%fouji%' OR name ILIKE '%multan%' OR locator_label ILIKE '%Road 1%' OR locator_label ILIKE '%Road 5%' ORDER BY name NULLS LAST LIMIT 40;"

echo "=== gali counts by parent_road ==="
$PS -c "SELECT parent_road, count(*) FROM geo.gali_index GROUP BY 1 ORDER BY 2 DESC LIMIT 30;"

echo "=== places: 4 dots / bazar / cantt / market ==="
$PS -c "SELECT id, name, category, confidence_level FROM geo.directory WHERE name ILIKE '%dot%' OR name ILIKE '%bazar%' OR name ILIKE '%bazaar%' OR name ILIKE '%cantt%' OR name ILIKE '%market%' OR name ILIKE '%masjid%' OR name ILIKE '%mosque%' ORDER BY name LIMIT 50;"

echo "=== search_index samples for road ==="
$PS -c "SELECT name, kind, confidence_level FROM geo.search_index WHERE name ILIKE 'Road %' OR name ILIKE '%Cantt Bazar%' OR name ILIKE '%4 Dot%' OR name ILIKE '%Four Dot%' ORDER BY name LIMIT 40;"

echo "=== schema tables ==="
$PS -c "SELECT table_name FROM information_schema.tables WHERE table_schema='geo' ORDER BY 1;"
