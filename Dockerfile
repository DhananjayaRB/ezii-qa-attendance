# Multi-stage Dockerfile for Attendance Management System

# Stage 1: Build the client (Vite frontend)
FROM node:20-alpine AS client-builder

WORKDIR /app

# Copy client package files
COPY client/package*.json ./client/
COPY shared/ ./shared/

# Install client dependencies
RUN cd client && npm ci --only=production

# Copy client source code and configuration
COPY client/ ./client/
COPY vite.config.ts ./
COPY tailwind.config.ts ./
COPY postcss.config.js ./
COPY tsconfig.json ./
COPY attached_assets/ ./attached_assets/

# Build the client
RUN cd client && npm run build

# Stage 2: Setup server dependencies
FROM node:20-alpine AS server-builder

WORKDIR /app

# Copy server package files
COPY server/package*.json ./server/
COPY shared/ ./shared/

# Install server dependencies
RUN cd server && npm ci --only=production

# Copy server source code
COPY server/ ./server/
COPY drizzle.config.ts ./

# Build the server (if needed)
RUN cd server && npm run build || echo "No build step for server"

# Stage 3: Production runtime
FROM node:20-alpine AS production

WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    tini \
    && addgroup -g 1001 -S nodejs \
    && adduser -S nextjs -u 1001

# Copy server files and dependencies
COPY --from=server-builder --chown=nextjs:nodejs /app/server/ ./server/
COPY --from=server-builder --chown=nextjs:nodejs /app/shared/ ./shared/

# Copy client build output to server/public
COPY --from=client-builder --chown=nextjs:nodejs /app/client/dist/ ./server/public/

# Copy database configuration
COPY --chown=nextjs:nodejs drizzle.config.ts ./

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Expose port
EXPOSE 3000

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Use tini for proper signal handling
USER nextjs
ENTRYPOINT ["tini", "--"]

# Start the server
CMD ["node", "server/src/index.js"]