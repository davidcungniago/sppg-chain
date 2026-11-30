FROM node:22-bookworm-slim

WORKDIR /app
COPY package.json package-lock.json ./
COPY versions/demo/frontend/package.json versions/demo/frontend/package-lock.json ./versions/demo/frontend/
RUN npm ci && npm ci --prefix versions/demo/frontend

COPY . .
RUN npm run build:demo

ENV NODE_ENV=production
