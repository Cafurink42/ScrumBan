# Kanban — Gestor de Tarefas

Aplicação de Kanban com sprints, tarefas, comentários e histórico de alterações.

| Parte  | Tecnologias                                          | Porta (dev) |
| ------ | ---------------------------------------------------- | ----------- |
| `api/` | Node.js 22, Express 5, SQLite (`better-sqlite3`)     | 3000        |
| `web/` | React 19, Vite, Tailwind, shadcn/ui                  | 5173        |

```
kanban/
├── api/                      API + banco SQLite
├── web/                      Front-end React
├── Dockerfile                Imagem de PRODUÇÃO (front + API juntos)
├── docker-compose.yml        Ambiente de DESENVOLVIMENTO com Docker
├── docker-compose.prod.yml   Subida em PRODUÇÃO (servidor)
└── Makefile                  Atalhos (Linux/macOS)
```

## Sumário

1. [Rodar em desenvolvimento](#1-rodar-em-desenvolvimento)
2. [Limpar o banco de dados](#2-limpar-o-banco-de-dados)
3. [Gerar a imagem e subir no servidor (produção)](#3-gerar-a-imagem-e-subir-no-servidor-produção)
4. [Operação no dia a dia](#4-operação-no-dia-a-dia)
5. [Problemas comuns](#5-problemas-comuns)
6. [Referência rápida](#6-referência-rápida)

---

## 1. Rodar em desenvolvimento

### Requisitos

- [Node.js](https://nodejs.org) **22 LTS ou mais novo**
- Não é preciso instalar Python nem Visual Studio Build Tools: o arquivo `api/.npmrc` faz o npm usar o binário pronto do `better-sqlite3`.

### Passo a passo (Windows, Linux e macOS)

São **dois terminais**, um para a API e outro para o front.

**Terminal 1 — API** (porta 3000)

```bash
cd api
npm ci
npm run seed     # só na primeira vez: cria o banco com dados de exemplo
npm run dev
```

**Terminal 2 — Front** (porta 5173)

```bash
cd web
npm ci
npm run dev
```

Abra **http://localhost:5173**. O front envia tudo que começa com `/api` para a porta 3000 (proxy do Vite).

**Login de exemplo:** `ana@exemplo.com` (ou `bruno`, `carla`, `diego`) — senha `123456`.

> **Atenção:** `npm run seed` **apaga e recria** todos os dados. Rode só na primeira vez, ou quando quiser voltar ao estado de exemplo.

> **Prompt de Comando (cmd) do Windows:** não use `;` para juntar comandos. Rode um por linha ou use `&&`. O `;` só funciona no PowerShell.

### Alternativa: desenvolvimento com Docker

Sobe API e front em containers, com o código montado: ao salvar um arquivo, o front (HMR) e a API (`node --watch`) recarregam sozinhos.

```bash
docker compose up -d --build     # ou: make up
```

- Front: http://localhost:5173 · API: http://localhost:3000/api/health
- Na primeira subida o banco é criado e populado automaticamente (mesmo login de exemplo acima).
- Logs: `docker compose logs -f` · Parar: `docker compose down` (o banco continua no volume).
- Instalou uma dependência nova? Rode `docker compose build --no-cache` e depois `docker compose up -d --renew-anon-volumes`.

> No Windows, se o projeto estiver numa pasta `C:\...`, o recarregamento automático dentro do container pode não funcionar. Mantenha o projeto dentro do WSL2 ou rode sem Docker (seção acima).

---

## 2. Limpar o banco de dados

O banco é o arquivo `api/kanban.db`. Se ele não existir, a API cria as tabelas vazias ao subir.

**Windows (cmd)** — pare a API com `Ctrl+C` e, dentro de `api`:

```bat
del kanban.db kanban.db-shm kanban.db-wal
rmdir /s /q uploads
npm run dev
```

**Linux / macOS:**

```bash
rm -rf kanban.db* uploads
npm run dev
```

Isso apaga também as fotos de perfil (`uploads`). Não rode o `npm run seed` depois, ou os usuários de exemplo voltam. Com o banco vazio, crie o seu usuário em **http://localhost:5173/cadastro**.

**Com Docker (desenvolvimento):** `docker compose down -v && docker compose up -d` (apaga o volume e recria com o seed).

---

## 3. Gerar a imagem e subir no servidor (produção)

A imagem de produção é **uma só**: o Express entrega o front já compilado e responde a `/api` na mesma porta. Nenhum IP ou endereço fica gravado na imagem — o front usa caminhos relativos —, então a mesma imagem funciona em qualquer servidor.

Diferenças em relação ao desenvolvimento: sem código montado, sem `--watch` e **sem seed automático**. O banco começa vazio e o primeiro usuário é criado em `/cadastro`.

### Requisitos

- **Máquina de build:** Docker (no Windows, Docker Desktop em execução).
- **Servidor:** Docker com Docker Compose v2.

### 3.1 Gerar a imagem (máquina de build)

Na raiz do projeto (onde está o `Dockerfile`):

```bash
docker build -t kanban:1.0.0 .
docker save -o kanban-1.0.0.tar kanban:1.0.0
```

O `docker save` gera o arquivo `kanban-1.0.0.tar`, que é a imagem pronta para levar ao servidor.

> Se o servidor for ARM (ex.: Raspberry Pi), gere com
> `docker buildx build --platform linux/arm64 -t kanban:1.0.0 --load .`

### 3.2 Preparar a porta (arquivo `.env`)

Por padrão a aplicação é publicada na porta **8080**. Para usar outra, crie um arquivo chamado `.env` ao lado do `docker-compose.prod.yml`:

```
KANBAN_PORTA=5173
```

> No Windows, confira se o arquivo não foi salvo como `.env.txt` (rode `dir /a`).

### 3.3 Levar os arquivos ao servidor

Copie para uma mesma pasta do servidor:

- `kanban-1.0.0.tar`
- `docker-compose.prod.yml`
- `.env` (se criou)

Com SSH:

```bash
scp kanban-1.0.0.tar docker-compose.prod.yml .env usuario@IP_DO_SERVIDOR:~/kanban/
```

> Se houver um registry Docker interno, dá para trocar o `save`/`load` por `docker tag` + `docker push` / `docker pull`.

### 3.4 Subir no servidor

**A ordem importa: primeiro `load`, depois `up`.**

```bash
docker load -i kanban-1.0.0.tar
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
```

Em cerca de 10 segundos o container deve aparecer como **`healthy`**.

### 3.5 Acessar

Abra `http://IP_DO_SERVIDOR:PORTA/cadastro` (de qualquer máquina da rede) e crie o primeiro usuário. Exemplo: `http://192.168.0.30:5173/cadastro`.

Teste rápido no próprio servidor: `curl http://localhost:PORTA/api/health` deve responder `{"ok":true}`.

### 3.6 Liberar a porta no firewall

Se o sistema abre no servidor mas não nas outras máquinas, libere a porta:

**Windows** (PowerShell como administrador):

```powershell
New-NetFirewallRule -DisplayName "Kanban 5173" -Direction Inbound -Protocol TCP -LocalPort 5173 -Action Allow
```

**Linux (ufw):**

```bash
sudo ufw allow 5173/tcp
```

---

## 4. Operação no dia a dia

Todos os comandos abaixo rodam no servidor, na pasta do `docker-compose.prod.yml`.

| O que fazer              | Comando                                                       |
| ------------------------ | ------------------------------------------------------------- |
| Ver o status             | `docker compose -f docker-compose.prod.yml ps`                |
| Ver os logs              | `docker compose -f docker-compose.prod.yml logs -f`           |
| Parar (mantém os dados)  | `docker compose -f docker-compose.prod.yml down`              |
| Subir de novo            | `docker compose -f docker-compose.prod.yml up -d`             |

O container usa `restart: unless-stopped`: volta sozinho quando o Docker ou o servidor reinicia. No Docker Desktop (Windows), ative a opção de iniciar o Docker junto com o Windows.

### Onde ficam os dados

O banco SQLite e as fotos de perfil ficam no volume Docker **`kanban-prod_kanban-dados`**, montado em `/data` no container.

- `down` e `up` **não** apagam os dados.
- `down -v` **apaga o volume e todos os dados**. Não use sem fazer backup.
- O volume precisa ficar em disco local do servidor (o SQLite usa modo WAL e não funciona bem em compartilhamento de rede).

### Atualizar para uma nova versão

1. Na máquina de build, gere a imagem com **outra tag** e exporte:

   ```bash
   docker build -t kanban:1.0.1 .
   docker save -o kanban-1.0.1.tar kanban:1.0.1
   ```

2. Copie o `.tar` para o servidor e carregue:

   ```bash
   docker load -i kanban-1.0.1.tar
   ```

3. Acrescente ao `.env` a versão a usar e suba de novo:

   ```
   KANBAN_PORTA=5173
   KANBAN_VERSAO=1.0.1
   ```

   ```bash
   docker compose -f docker-compose.prod.yml up -d
   ```

Os dados continuam no volume. Para voltar à versão anterior, ajuste `KANBAN_VERSAO` e rode o `up -d` novamente.

### Backup do banco

Não copie o arquivo `.db` com o sistema rodando: use o backup do próprio SQLite. Os dois primeiros comandos geram o arquivo e o copiam para a pasta atual; o terceiro remove a cópia temporária de dentro do container.

```bash
docker compose -f docker-compose.prod.yml exec kanban node -e "require('better-sqlite3')('/data/kanban.db').backup('/data/backup.db').then(() => process.exit(0))"
docker cp kanban-prod-kanban-1:/data/backup.db ./backup.db
docker compose -f docker-compose.prod.yml exec kanban rm /data/backup.db
```

O nome do container (`kanban-prod-kanban-1`) pode ser confirmado com `docker ps`. Em Linux/macOS existe o atalho `make prod-backup`, que já nomeia o arquivo com data e hora.

---

## 5. Problemas comuns

| Sintoma | Causa e solução |
| ------- | --------------- |
| `Unknown command: "ci;"` no Windows | Você está no Prompt de Comando (cmd), onde `;` não separa comandos. Rode um comando por linha ou use `&&`. |
| `npm ci` falha citando `node-gyp` ou Python | O `api/.npmrc` não está na pasta. Ele deve conter `ignore-scripts=true`. |
| `pull access denied for kanban` | A imagem ainda não foi carregada no servidor. Rode `docker load -i kanban-1.0.0.tar` **antes** do `up -d`. |
| `failed to read dockerfile` ao subir no servidor | Mesma causa da linha acima: sem a imagem carregada, o Compose tenta buildar. No servidor não há `Dockerfile`. |
| A porta continua 8080 | O `.env` não foi lido. Verifique o nome (`.env`, sem `.txt`) e se está na mesma pasta do `docker-compose.prod.yml`. |
| Abre no servidor, mas não nas outras máquinas | Firewall bloqueando a porta. Veja a seção 3.6. |
| `port is already allocated` | Outro programa usa a porta. Troque `KANBAN_PORTA` no `.env` ou pare o outro programa. |
| Container não fica `healthy` | Veja `docker compose -f docker-compose.prod.yml logs`. |
| Depois de limpar o banco o navegador pede login | Normal: a sessão antiga não existe mais. Cadastre-se em `/cadastro`. |

---

## 6. Referência rápida

### Variáveis de ambiente da API

| Variável     | Padrão (dev)       | Em produção (imagem) | Função                                              |
| ------------ | ------------------ | -------------------- | --------------------------------------------------- |
| `PORT`       | `3000`             | `3000`               | Porta da API dentro do container                    |
| `DB_PATH`    | `api/kanban.db`    | `/data/kanban.db`    | Caminho do arquivo SQLite (as fotos ficam ao lado, em `uploads/`) |
| `STATIC_DIR` | (vazio)            | `/app/public`        | Pasta do front compilado. Vazia em dev, quando o Vite serve o front |

### Variáveis do `docker-compose.prod.yml` (arquivo `.env`)

| Variável        | Padrão  | Função                           |
| --------------- | ------- | -------------------------------- |
| `KANBAN_PORTA`  | `8080`  | Porta publicada no servidor      |
| `KANBAN_VERSAO` | `1.0.0` | Tag da imagem `kanban:<versão>`  |

### Pontos de atenção de segurança

- O cadastro (`/cadastro`) é **aberto**: qualquer pessoa que alcance o servidor na rede pode criar uma conta.
- O acesso é por **HTTP**, sem criptografia. Use apenas em rede interna confiável, ou coloque um proxy reverso com HTTPS na frente.
- A sprint ativa é calculada com a data em UTC (`date('now')` do SQLite), então a virada de uma sprint para a próxima acontece às 21h no horário de Brasília.
