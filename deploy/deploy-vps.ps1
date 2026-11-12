# Run ON THE VPS (or via SSH) from repo root after git pull.
# Example: ssh root@YOUR_VPS "cd /opt/commucircle && git pull && pwsh deploy/deploy-vps.ps1"
$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Test-Path "deploy/.env")) {
  Write-Error "Missing deploy/.env — copy deploy/.env.production.example and fill secrets."
}
Push-Location deploy
try {
  docker compose -f docker-compose.prod.yml --env-file .env up -d --build api web admin
  docker compose -f docker-compose.prod.yml --env-file .env ps
  Write-Host "API health (localhost):" 
  curl.exe -s http://127.0.0.1:3011/v1/health
} finally {
  Pop-Location
}
