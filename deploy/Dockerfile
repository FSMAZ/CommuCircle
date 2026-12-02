# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
COPY apps/mobile/package.json apps/mobile/
COPY packages/ui/package.json packages/ui/
COPY packages/domain/package.json packages/domain/
COPY packages/api-client/package.json packages/api-client/
COPY packages/config/package.json packages/config/
COPY services/api/package.json services/api/
RUN pnpm install --frozen-lockfile

FROM deps AS api-build
COPY packages/domain/src packages/domain/src
COPY services/api services/api
WORKDIR /app/services/api
RUN pnpm exec prisma generate && pnpm run build

FROM base AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules /app/node_modules
COPY --from=deps /app/services/api/node_modules /app/services/api/node_modules
COPY --from=api-build /app/services/api/dist /app/services/api/dist
COPY --from=api-build /app/services/api/prisma /app/services/api/prisma
COPY --from=api-build /app/services/api/package.json /app/services/api/package.json
COPY deploy/api-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh && mkdir -p /app/services/api/uploads
WORKDIR /app/services/api
EXPOSE 3001
ENTRYPOINT ["/entrypoint.sh"]

FROM deps AS web-build
# Copy package sources only — full `COPY packages` clobbers pnpm's node_modules symlinks.
COPY packages/ui/src packages/ui/src
COPY packages/ui/tsconfig.json packages/ui/tsconfig.json
COPY packages/domain/src packages/domain/src
COPY apps/web apps/web
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
ARG NEXT_PUBLIC_APP_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV API_PROXY_TARGET=http://api:3001
ENV NEXT_PUBLIC_API_BASE_URL=
ENV NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
WORKDIR /app
RUN pnpm --filter web build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=web-build /app/apps/web/.next/standalone ./
COPY --from=web-build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build /app/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]

FROM deps AS admin-build
COPY apps/admin apps/admin
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_PROXY_TARGET=http://api:3001
WORKDIR /app
RUN pnpm --filter admin build

FROM node:22-bookworm-slim AS admin
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3002
ENV HOSTNAME=0.0.0.0
COPY --from=admin-build /app/apps/admin/.next/standalone ./
COPY --from=admin-build /app/apps/admin/.next/static ./apps/admin/.next/static
RUN mkdir -p ./apps/admin/public
EXPOSE 3002
CMD ["node", "apps/admin/server.js"]
