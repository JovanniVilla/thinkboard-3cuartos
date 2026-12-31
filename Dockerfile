# ==========================================
# Etapa 1: Compilación del Frontend (Vite)
# ==========================================
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

# Limitar CPU, hilos, sockets y memoria durante el build
# para no congelar VPS con pocos núcleos (2 vCPU) compartidos con otros servicios
ENV GOMAXPROCS=1 \
    UV_THREADPOOL_SIZE=2 \
    NODE_OPTIONS="--max-old-space-size=1536" \
    npm_config_maxsockets=3 \
    npm_config_audit=false \
    npm_config_fund=false \
    npm_config_progress=false

# Copiar manifiestos del frontend para maximizar caché de capas
COPY frontend/package*.json ./
RUN --mount=type=cache,target=/root/.npm \
    nice -n 19 npm ci --legacy-peer-deps --prefer-offline --no-audit --no-fund

# Copiar código y compilar bundle estático con prioridad mínima de CPU
COPY frontend/ ./
RUN nice -n 19 npm run build

# ==========================================
# Etapa 2: Entorno de Producción (Backend)
# ==========================================
FROM node:20-alpine

WORKDIR /app/backend
ENV NODE_ENV=production

# Copiar manifiestos del backend para maximizar caché de capas
COPY backend/package*.json ./

# Instalación limpia solo de producción con límites de CPU/RAM/I-O
RUN --mount=type=cache,target=/root/.npm \
    NODE_OPTIONS="--max-old-space-size=512" \
    UV_THREADPOOL_SIZE=2 \
    npm_config_maxsockets=3 \
    nice -n 19 npm ci --omit=dev --legacy-peer-deps --prefer-offline --no-audit --no-fund

# Copiar código fuente del backend
COPY backend/ ./

# Copiar exclusivamente los archivos estáticos compilados del frontend
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Crear directorio para almacenamiento persistente de archivos subidos
RUN mkdir -p /app/uploads && chmod 777 /app/uploads

EXPOSE 5001

# Arrancar Node directamente (ahorra RAM de wrappers npm/sh y respeta SIGTERM)
CMD ["node", "src/server.js"]
