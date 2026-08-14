# syntax=docker/dockerfile:1.7
FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*

FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV PATH=/app/node_modules/.bin:${PATH}
COPY --from=dependencies /app/node_modules ./node_modules
RUN ln -s /app/node_modules/.bin/codex /usr/local/bin/codex
COPY --from=build /app/.next ./.next
COPY --from=build /app/package.json /app/next.config.ts /app/tsconfig.json ./
COPY --from=build /app/src ./src
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/drizzle.config.ts ./drizzle.config.ts
USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
