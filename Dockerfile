# Servicio de licencias de los sistemas de Bitsys.
#   docker compose up -d --build
# Al arrancar aplica las migraciones pendientes y luego inicia el servicio.

FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# 1) Dependencias y compilación
FROM base AS build
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY . .
# prisma generate no se conecta a la base, pero la configuración exige una URL: se le da una de mentira.
RUN DATABASE_URL=postgresql://x:x@localhost:5432/x npx prisma generate \
  && npm run build && npm prune --omit=dev

# 2) Imagen final (sin herramientas de desarrollo)
FROM base AS final
ENV NODE_ENV=production \
    PORT=4000 \
    DIR_VERSIONES=/app/datos/versiones
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts /app/package.json ./
RUN mkdir -p /app/datos/versiones && chown -R node:node /app/datos
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/salud').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
