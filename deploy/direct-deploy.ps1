# Direct deploy WITHOUT git push.
# Syncs local tree to VPS over SSH, then rebuilds containers.
#
# Usage (PowerShell):
#   $env:CC_DEPLOY_HOST = "root@YOUR_VPS_IP"
#   pwsh deploy/direct-deploy.ps1
#
# Optional:
#   $env:CC_DEPLOY_PATH = "/opt/commucircle"   # default

$ErrorActionPreference = "Stop"
$HostTarget = $env:CC_DEPLOY_HOST
$RemotePath = if ($env:CC_DEPLOY_PATH) { $env:CC_DEPLOY_PATH } else { "/opt/commucircle" }

if (-not $HostTarget) {
  Write-Error "Set CC_DEPLOY_HOST first, e.g. `$env:CC_DEPLOY_HOST='root@1.2.3.4'"
}

$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$Archive = Join-Path $env:TEMP "commucircle-deploy-$Stamp.tgz"

Write-Host "Packing source (no node_modules / .git / secrets / bulky geo rebuilds)…"
# Prefer tar (Windows 10+); excludes keep the upload small.
tar -czf $Archive `
  --exclude=node_modules `
  --exclude=.git `
  --exclude=apps/web/.next `
  --exclude=apps/admin/.next `
  --exclude=services/api/dist `
  --exclude=services/api/uploads `
  --exclude=./data/*.pbf `
  --exclude="*.log" `
  --exclude=deploy/.env `
  --exclude=services/api/.env `
  --exclude=services/api/.env.local `
  --exclude=apps/web/.env `
  --exclude=apps/web/.env.local `
  --exclude=apps/admin/.env `
  --exclude=apps/admin/.env.local `
  --exclude=services/api/secrets `
  --exclude=geo-data/malir-cantt-askari/data `
  --exclude=geo-data/malir-cantt-askari/exports `
  --exclude=geo-data/malir-cantt-askari/screenshots `
  --exclude=geo-data/malir-cantt-askari/maps `
  --exclude=.claude `
  --exclude="Docs/platform SS" `
  --exclude=Docs/communication-evidence `
  --exclude=pricing_shots `
  -C $Root .

Write-Host "Uploading to ${HostTarget}:${RemotePath} …"
scp $Archive "${HostTarget}:/tmp/commucircle-deploy.tgz"

Write-Host "Extract + rebuild on VPS…"
$RemoteCmd = (
  "set -e",
  "mkdir -p '$RemotePath'",
  "cd '$RemotePath'",
  "tar -xzf /tmp/commucircle-deploy.tgz",
  "rm -f /tmp/commucircle-deploy.tgz",
  "if [ ! -f deploy/.env ]; then echo 'Missing deploy/.env on server'; exit 1; fi",
  "chmod +x geo-data/initdb/10_load_dataset.sh deploy/ensure-geo-env.sh || true",
  "bash deploy/ensure-geo-env.sh '$RemotePath/deploy/.env'",
  "cd deploy",
  "docker compose -f docker-compose.prod.yml --env-file .env up -d geo-postgis",
  "docker compose -f docker-compose.prod.yml --env-file .env up -d --build api web admin",
  "docker compose -f docker-compose.prod.yml --env-file .env ps",
  "curl -sS http://127.0.0.1:3011/v1/health || true"
) -join " && "
ssh $HostTarget $RemoteCmd

Remove-Item $Archive -Force -ErrorAction SilentlyContinue
Write-Host "Direct deploy finished."
