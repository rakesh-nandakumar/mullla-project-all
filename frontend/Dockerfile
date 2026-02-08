# Frontend Dockerfile
FROM node:20 AS base

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY bun.lockb* ./

# Install dependencies
FROM base AS deps
RUN npm ci --legacy-peer-deps && npm cache clean --force

# Build stage
FROM deps AS builder
COPY . .
RUN npm run build

# Development stage - Vite dev server
FROM base AS development
RUN npm ci --legacy-peer-deps && npm cache clean --force
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Production stage - use nginx to serve static files
FROM nginx:alpine AS production

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built files from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
