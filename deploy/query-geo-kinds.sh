#!/bin/bash
cd /opt/commucircle/deploy
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT kind, count(*) FROM geo.search_index GROUP BY 1 ORDER BY 2 DESC LIMIT 40;"
echo "---"
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT category, count(*) FROM geo.directory WHERE confidence_level IN ('HIGH','MEDIUM') GROUP BY 1 ORDER BY 2 DESC;"
echo "--- mosques sample ---"
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT name, category FROM geo.directory WHERE category ILIKE '%MOSQUE%' OR name ILIKE '%masjid%' LIMIT 15;"
echo "--- shops sample ---"
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -c "SELECT name, category FROM geo.directory WHERE category IN ('SHOP','MALL_MARKET','SUPERMARKET_GROCERY','RESTAURANT','CAFE') LIMIT 20;"
