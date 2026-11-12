#!/bin/sh
set -e
cd /app/services/api
pnpm exec prisma generate
pnpm exec prisma migrate deploy
exec node dist/services/api/src/main.js
