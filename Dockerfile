FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies from the lockfile so builds are reproducible
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build Next.js app
RUN npm run build

# Production image
FROM node:20-alpine AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

RUN apk add --no-cache sqlite openssl

# Install only production dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy built app and necessary files
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/next.config.js ./

COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod 755 /docker-entrypoint.sh

# Run as the unprivileged "node" user (uid 1000). It only needs to write
# the SQLite data directory and the Next.js cache.
RUN mkdir -p /app/prisma/data /app/.next/cache \
    && chown -R node:node /app/prisma/data /app/.next/cache
USER node

EXPOSE 3000

ENTRYPOINT ["/docker-entrypoint.sh"]
