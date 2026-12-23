FROM node:26-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY web/package.json ./web/package.json
RUN npm ci --legacy-peer-deps --workspace amadeus

COPY web ./web
ARG VITE_NOVELTY=false
ARG VITE_DEVELOPMENT_NOTICE=true
RUN npm run build --workspace amadeus

FROM nginx:1.31-alpine

COPY --from=build /app/web/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
