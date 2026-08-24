FROM node:20-alpine AS deps
WORKDIR /app
# package-lock.json is created by `npm install`; if absent, fall back to
# `npm install` (lock file is regenerated). For deterministic builds, commit
# your lock file and this COPY will pick it up.
COPY package.json ./
COPY package-lock.json* ./
COPY prisma ./prisma
RUN npm install --no-audit --no-fund && npx prisma generate

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
RUN mkdir -p /app/public/uploads && chown -R node:node /app
USER node
EXPOSE 3000
CMD ["sh", "-c", "npx prisma db push --accept-data-loss=false && npm run start"]