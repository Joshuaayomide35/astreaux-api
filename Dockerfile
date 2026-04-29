# Multi-stage build for optimized Docker image
FROM node:20-alpine AS base

# Install dumb-init and netcat for proper signal handling and health checks
RUN apk add --no-cache dumb-init netcat-openbsd

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies with npm (more reliable in Docker)
RUN npm config set registry https://registry.npmjs.org/ && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm install --production=false

# Copy application code
COPY . .

# Build stage (if you have any build steps in the future)
FROM base AS builder

# Run any migrations or build steps here if needed
# RUN yarn build

# Production stage
FROM base AS production

# Remove dev dependencies
RUN npm prune --production

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership of app directory
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node -e "require('http').get('http://localhost:3001/api-docs', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "app.js"]

