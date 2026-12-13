COMPOSE = docker compose

.DEFAULT_GOAL := help
.PHONY: help up down restart build rebuild logs logs-api logs-web ps prod-build prod-save prod-up prod-down prod-logs prod-backup \
        seed reset-db sh-api sh-web install dev-api dev-web clean

help: ## Lista os comandos disponíveis
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "} {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

# ---------- Docker ----------

up: ## Sobe API e front em segundo plano
	$(COMPOSE) up -d --build
	@echo ""
	@echo "  Front: http://localhost:5173"
	@echo "  API:   http://localhost:3000/api/tarefas"

down: ## Para e remove os containers (mantém o banco)
	$(COMPOSE) down

restart: ## Reinicia os containers
	$(COMPOSE) restart

build: ## Builda as imagens
	$(COMPOSE) build

rebuild: ## Builda do zero (use após mudar package.json)
	$(COMPOSE) build --no-cache
	$(COMPOSE) up -d --renew-anon-volumes

logs: ## Acompanha os logs de tudo
	$(COMPOSE) logs -f

logs-api: ## Acompanha os logs da API
	$(COMPOSE) logs -f api

logs-web: ## Acompanha os logs do front
	$(COMPOSE) logs -f web

ps: ## Mostra o status dos containers
	$(COMPOSE) ps

seed: ## Recria os dados de exemplo no banco
	$(COMPOSE) exec api npm run seed

reset-db: ## Apaga o volume do banco e sobe de novo (seed automático)
	$(COMPOSE) down -v
	$(COMPOSE) up -d

sh-api: ## Abre um shell no container da API
	$(COMPOSE) exec api sh

sh-web: ## Abre um shell no container do front
	$(COMPOSE) exec web sh

clean: ## Remove containers, volumes e imagens do projeto
	$(COMPOSE) down -v --rmi local

# ---------- Sem Docker ----------

install: ## Instala as dependências localmente
	cd api && npm install
	cd web && npm install

dev-api: ## Roda a API localmente (porta 3000)
	cd api && ([ -f kanban.db ] || npm run seed) && npm run dev

dev-web: ## Roda o front localmente (porta 5173)
	cd web && npm run dev

# ---------- Produção (servidor) ----------
PROD = docker compose -f docker-compose.prod.yml
VERSAO ?= 1.0.0

prod-build: ## Builda a imagem de produção (kanban:$(VERSAO))
	docker build -t kanban:$(VERSAO) .

prod-save: ## Exporta a imagem para kanban-$(VERSAO).tar (levar ao servidor)
	docker save -o kanban-$(VERSAO).tar kanban:$(VERSAO)

prod-up: ## Sobe a produção (porta 8080)
	KANBAN_VERSAO=$(VERSAO) $(PROD) up -d

prod-down: ## Para a produção (mantém o banco)
	$(PROD) down

prod-logs: ## Acompanha os logs da produção
	$(PROD) logs -f

prod-backup: ## Faz backup do banco em ./backup-AAAAMMDD-HHMM.db
	$(PROD) exec kanban node -e "require('better-sqlite3')('/data/kanban.db').backup('/data/backup.db').then(() => process.exit(0))"
	docker cp $$($(PROD) ps -q kanban):/data/backup.db ./backup-$$(date +%Y%m%d-%H%M).db
	$(PROD) exec kanban rm /data/backup.db
