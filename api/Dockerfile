FROM node:22-slim

# Pastas da aplicação e do banco pertencem ao usuário "node" (uid 1000)
RUN mkdir -p /app /data && chown node:node /app /data
WORKDIR /app
USER node

# .npmrc: usa o binário pronto do better-sqlite3 (sem compilar)
COPY --chown=node:node package*.json .npmrc ./
RUN npm ci

COPY --chown=node:node . .

ENV PORT=3000 \
    DB_PATH=/data/kanban.db
EXPOSE 3000

# Na primeira subida (banco ainda não existe) roda o seed automaticamente
CMD ["sh", "-c", "[ -f \"$DB_PATH\" ] || npm run seed; npm run dev"]
