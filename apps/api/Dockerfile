FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/typescript-config/package.json packages/typescript-config/
COPY packages/eslint-config/package.json packages/eslint-config/
COPY packages/db/package.json packages/db/
COPY packages/ui/package.json packages/ui/
COPY apps/api/package.json apps/api/
COPY apps/worker/package.json apps/worker/
COPY apps/agent/package.json apps/agent/
COPY apps/web/package.json apps/web/
COPY apps/app/package.json apps/app/
RUN pnpm install --frozen-lockfile

FROM base AS runtime
ENV NODE_ENV=development
COPY --from=deps /app /app
COPY packages/typescript-config packages/typescript-config
COPY packages/db packages/db
COPY apps/api apps/api
WORKDIR /app/apps/api
EXPOSE 4000
CMD ["pnpm", "start"]
