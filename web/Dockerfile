FROM node:26-alpine AS build

WORKDIR /app
RUN npm install --global pnpm@12.9.0

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/package.json
COPY web/package.json ./web/package.json
RUN pnpm install --frozen-lockfile --filter amadeus-web

COPY web ./web
ARG VITE_NOVELTY=false
ARG VITE_DEVELOPMENT_NOTICE=true
RUN pnpm --filter amadeus-web run build

FROM nginx:1.31-alpine

COPY --from=build /app/web/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
