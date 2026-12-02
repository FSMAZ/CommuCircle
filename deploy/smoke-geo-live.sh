#!/bin/bash
set -euo pipefail
cd /opt/commucircle/deploy
echo "== health =="
curl -sS http://127.0.0.1:3011/v1/health
echo
echo "== geo env (redacted) =="
docker compose -f docker-compose.prod.yml --env-file .env exec -T api sh -c 'printenv GEO_DATABASE_URL' | sed 's#://[^@]*@#://***@#'
echo "== search_index count =="
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -tAc 'SELECT count(*) FROM geo.search_index;'
echo "== askari autocomplete via DB function =="
docker compose -f docker-compose.prod.yml --env-file .env exec -T geo-postgis \
  psql -U commucircle_geo -d malir_cantt_askari -tAc "SELECT name, kind FROM geo.autocomplete('askari', 5);"
echo "== API can reach geo DB =="
docker compose -f docker-compose.prod.yml --env-file .env exec -T api node -e "const {Pool}=require('pg'); const p=new Pool({connectionString:process.env.GEO_DATABASE_URL, connectionTimeoutMillis:5000}); p.query('select count(*)::int as n from geo.search_index').then(r=>{console.log('api_pool_ok', r.rows[0].n); return p.end();}).catch(e=>{console.error('api_pool_fail', e.message); process.exit(1);});"
echo "== unauth geo endpoint expect 401 =="
code=$(curl -sS -o /tmp/geo_ac.json -w "%{http_code}" "http://127.0.0.1:3011/v1/geo/autocomplete?q=askari&limit=5" || true)
echo "http=$code"
head -c 180 /tmp/geo_ac.json; echo
echo "== share page =="
curl -sS -o /dev/null -w "http=%{http_code}\n" "http://127.0.0.1:3030/share/route"
echo "== public share page via nginx =="
curl -sS -o /dev/null -w "http=%{http_code}\n" "https://commucircle.com/share/route" || true
echo "== compose ps =="
docker compose -f docker-compose.prod.yml --env-file .env ps
