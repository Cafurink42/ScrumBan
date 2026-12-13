# Imagem de PRODUÇÃO (servidor): front compilado + API numa única imagem.
# O ambiente de desenvolvimento continua no docker-compose.yml (api/ e web/).
#
#   docker build -t kanban:1.0.0 .

# ---------- 1) Compila o front (React + Vite) ----------
FROM node:22-slim AS web
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# ---------- 2) Dependências de produção da API ----------
FROM node:22-slim AS api-deps
WORKDIR /app
COPY api/package*.json api/.npmrc ./
RUN npm ci --omit=dev

# ---------- 3) Imagem final ----------
FROM node:22-slim

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/data/kanban.db \
    STATIC_DIR=/app/public

# /data guarda o banco SQLite e a pasta uploads (fotos de perfil)
RUN mkdir -p /data && chown node:node /data
WORKDIR /app

COPY --from=api-deps /app/node_modules ./node_modules
COPY api/package.json ./
COPY api/src ./src
COPY --from=web /web/dist ./public

USER node
VOLUME /data
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + process.env.PORT + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Sem seed automático: o banco começa vazio e as tabelas são criadas na subida.
CMD ["node", "src/server.js"]
