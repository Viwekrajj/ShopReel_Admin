# --- Build stage -------------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app

# Build-time API base URL (passed via --build-arg). Falls back to local.
ARG VITE_API_BASE_URL=http://localhost:8080
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Runtime stage -----------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

# Cloud Run sets $PORT (default 8080). Use it via envsubst at boot.
ENV PORT=8080

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

# Drop privileges where possible; nginx still needs to bind to $PORT.
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
