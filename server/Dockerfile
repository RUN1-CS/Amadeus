FROM node:26-bookworm-slim AS build

WORKDIR /app
RUN npm install --global pnpm@12.9.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/package.json
COPY web/package.json ./web/package.json
RUN pnpm install --frozen-lockfile --filter amadeus-server...

COPY server ./server
RUN pnpm --filter amadeus-server run build

FROM node:26-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production
RUN npm install --global pnpm@12.9.0

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl gnupg \
    && install -d /usr/share/keyrings \
    && curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc \
      | gpg --dearmor -o /usr/share/keyrings/postgresql.gpg \
    && echo "deb [signed-by=/usr/share/keyrings/postgresql.gpg] https://apt.postgresql.org/pub/repos/apt bookworm-pgdg main" \
      > /etc/apt/sources.list.d/pgdg.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends postgresql-client-17 \
    && rm -rf /var/lib/apt/lists/*

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/package.json
COPY web/package.json ./web/package.json
RUN pnpm install --frozen-lockfile --prod --filter amadeus-server

COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/db/migrations ./server/dist/db/migrations
COPY --from=build /app/server/ai/tools/tools-config/tools.example.yml ./server/ai/tools/tools-config/tools.example.yml
RUN touch ./server/ai/tools/tools-config/tools.yml

EXPOSE 8080

CMD ["pnpm", "--filter", "amadeus-server", "start"]
