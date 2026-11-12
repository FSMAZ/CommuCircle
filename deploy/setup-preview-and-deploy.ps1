# Deploy all local changes + Phase 8 launch preview + test accounts.
#
# Usage:
#   $env:CC_DEPLOY_HOST = "root@187.127.213.99"
#   pwsh deploy/setup-preview-and-deploy.ps1

$ErrorActionPreference = "Stop"
$HostTarget = if ($env:CC_DEPLOY_HOST) { $env:CC_DEPLOY_HOST } else { "root@187.127.213.99" }
$RemotePath = if ($env:CC_DEPLOY_PATH) { $env:CC_DEPLOY_PATH } else { "/opt/commucircle" }

function New-SafePassword {
  param([string]$Prefix)
  $chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $bytes = New-Object byte[] 10
  $rng.GetBytes($bytes)
  $suffix = -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
  return "${Prefix}${suffix}"
}

$AdminPass = New-SafePassword -Prefix "CcAdminPreview2026"
$TestPass = New-SafePassword -Prefix "CcTestPreview2026"
$PreviewEmails = "admin@commucircle.com,test.captain@commucircle.com,test.circler@commucircle.com"

Write-Host "=== Step 1: Direct deploy (sync + rebuild) ==="
$env:CC_DEPLOY_HOST = $HostTarget
& (Join-Path $PSScriptRoot "direct-deploy.ps1")

Write-Host ""
Write-Host "=== Step 2: Enable launch preview + seed accounts on VPS ==="

$RemoteSetup = "set -e; cd '$RemotePath/deploy'; " +
  "grep -q '^COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=' .env && sed -i 's/^COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=.*/COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true/' .env || echo 'COMMUCIRCLE_LAUNCH_PREVIEW_ENABLED=true' >> .env; " +
  "grep -q '^COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS=' .env && sed -i 's|^COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS=.*|COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS=$PreviewEmails|' .env || echo 'COMMUCIRCLE_LAUNCH_PREVIEW_EMAILS=$PreviewEmails' >> .env; " +
  "grep -q '^ADMIN_PASSWORD=' .env && sed -i 's/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$AdminPass/' .env || echo 'ADMIN_PASSWORD=$AdminPass' >> .env; " +
  "grep -q '^ADMIN_EMAIL=' .env || echo 'ADMIN_EMAIL=admin@commucircle.com' >> .env; " +
  "docker compose -f docker-compose.prod.yml --env-file .env up -d api; " +
  "sleep 10; " +
  "docker compose -f docker-compose.prod.yml --env-file .env exec -T -e ADMIN_SEED_ROTATE=true -e ADMIN_PASSWORD=$AdminPass -e NODE_ENV=production api pnpm prisma:seed; " +
  "docker compose -f docker-compose.prod.yml --env-file .env exec -T -e PREVIEW_TEST_SEED=yes -e PREVIEW_TEST_PASSWORD=$TestPass -e NODE_ENV=production api node prisma/ensure-preview-test-users.js; " +
  "curl -sS http://127.0.0.1:3011/v1/health"

ssh $HostTarget $RemoteSetup

Write-Host ""
Write-Host "=========================================="
Write-Host "  DEPLOY + PREVIEW TEST READY"
Write-Host "=========================================="
Write-Host ""
Write-Host "Site:  https://commucircle.com/sign-in"
Write-Host "Admin: https://admin.commucircle.com"
Write-Host ""
Write-Host "Launch: pre-launch until 14 Sep 2026 00:00 PKT"
Write-Host "Preview enabled for test accounts below."
Write-Host ""
Write-Host "  ADMIN - admin panel + product preview"
Write-Host "    Email:    admin@commucircle.com"
Write-Host "    Password: $AdminPass"
Write-Host ""
Write-Host "  CAPTAIN - route builder and dashboard"
Write-Host "    Email:    test.captain@commucircle.com"
Write-Host "    Password: $TestPass"
Write-Host ""
Write-Host "  CIRCLER - discovery and ride requests"
Write-Host "    Email:    test.circler@commucircle.com"
Write-Host "    Password: $TestPass"
Write-Host ""
Write-Host "Save these passwords. They are not stored in git."
Write-Host "=========================================="
