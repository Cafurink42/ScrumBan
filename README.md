# Gestor de Tarefas (Kanban) — Aula React + Forms

```
react-forms/
├── api/   Node + Express + SQLite (better-sqlite3)
└── web/   React + Vite + Tailwind + shadcn/ui (JavaScript)
```

## Rodando com Docker (recomendado)

```bash
make up        # builda e sobe tudo → http://localhost:5173
make logs      # acompanha os logs
make down      # para (o banco continua no volume)
make help      # lista todos os comandos
```

- O código é montado nos containers: editar arquivos recarrega o front (HMR) e a API (`node --watch`).
- Na primeira subida o banco é criado e populado automaticamente.
- **Login de exemplo:** `ana@exemplo.com` (ou `bruno`, `carla`, `diego`) — senha `123456`.
- `make seed` recria os dados de exemplo; `make reset-db` apaga o banco e começa do zero.
- Instalou uma dependência nova? Rode `make rebuild`.

## Rodando sem Docker

```bash
# API (porta 3000)
cd api
npm install
npm run seed   # cria kanban.db com dados de exemplo
npm run dev

# Front (porta 5173) — /api é redirecionado para a porta 3000 pelo proxy do Vite
cd web
npm install
npm run dev
```

**No Windows** os comandos são os mesmos (PowerShell, dois terminais), só que sem o `make`.
Use Node 22 LTS ou mais novo. O arquivo `api/.npmrc` faz o npm usar o binário pronto do
`better-sqlite3`, então não é preciso instalar Python nem Visual Studio Build Tools.
O `npm run seed` apaga e recria tudo: rode só na primeira vez.

## Produção (servidor)

O `Dockerfile` da raiz gera **uma única imagem** com o front compilado e a API: o Express
entrega o React e responde a `/api` na mesma porta. Diferenças em relação ao ambiente de dev:
sem código montado, sem `--watch`, sem seed automático (o banco começa vazio e o primeiro
usuário se cadastra em `/cadastro`).

```bash
# 1) Na sua máquina (Windows ou Linux): gerar a imagem e exportar
docker build -t kanban:1.0.0 .
docker save -o kanban-1.0.0.tar kanban:1.0.0

# 2) Copiar kanban-1.0.0.tar e docker-compose.prod.yml para o servidor, e lá:
docker load -i kanban-1.0.0.tar
docker compose -f docker-compose.prod.yml up -d      # http://<servidor>:8080
```

- Porta e versão podem ser trocadas por variáveis: `KANBAN_PORTA=80 KANBAN_VERSAO=1.0.1 docker compose ...`
- Banco e fotos ficam no volume `kanban-prod_kanban-dados`; `docker compose down` **não** apaga os dados (`down -v` apaga).
- Nova versão: build com outra tag, `docker load` no servidor e `KANBAN_VERSAO=<nova> docker compose -f docker-compose.prod.yml up -d`.
- Backup: `make prod-backup` (usa a API de backup do SQLite; não copie o `.db` com o sistema rodando).
- Com registry interno, troque o `save`/`load` por `docker tag` + `docker push` / `docker pull`.
- O servidor é ARM? Gere com `docker buildx build --platform linux/arm64 -t kanban:1.0.0 --load .`

## Front-end

### Rotas (React Router)

| Rota                   | Página           | O que faz                                                        |
| ---------------------- | ---------------- | ---------------------------------------------------------------- |
| `/login`               | `Login`          | Entrar (pública)                                                 |
| `/cadastro`            | `Cadastro`       | Criar conta e já entrar (pública)                                |
| `/`                    | `Home`           | Quadro Kanban filtrado pela sprint (abre na ativa), busca e responsável (na URL) |
| `/tarefas/nova`        | `NovaTarefa`     | Cria tarefa (`?status=sprint` já abre na coluna escolhida)       |
| `/tarefas/:id`         | `TarefaDetalhes` | Detalhes, troca de status, histórico, exclusão e comentários     |
| `/tarefas/:id/editar`  | `EditarTarefa`   | Edita a tarefa                                                   |
| `/sprints/nova`        | `NovaSprint`     | **Esqueleto** da criação de sprint (exercício da aula)           |
| `/usuarios`            | `Usuarios`       | Lista de usuários                                                |
| `*`                    | `NaoEncontrado`  | 404                                                              |

Todas as rotas, exceto login e cadastro, ficam dentro de `<RotaProtegida>`: sem login,
o usuário vai para `/login` e, depois de entrar, volta para a página que tentou abrir.

### Estrutura de `web/src`

```
lib/api.js               cliente HTTP (fetch) — envia o token e trata erros/401
lib/token.js             guarda o token de login no localStorage
lib/constants.js         colunas e prioridades
contexts/AuthProvider    usuário logado + entrar / cadastrar / sair
hooks/useAuth.js         acessa o contexto acima
hooks/useUsuarios.js     lista de usuários (select de responsável, filtro)
hooks/useSprints.js      lista de sprints + sprint ativa
hooks/useTarefa.js       carrega uma tarefa pelo id
components/Rotas.jsx     <RotaProtegida> e <RotaPublica>
components/TaskForm.jsx  formulário controlado (criar/editar) com validação
components/CommentForm   formulário controlado de comentário
components/TaskHistory   botão + painel lateral com o histórico da tarefa
components/Kanban*.jsx   quadro, colunas e cards (arrastar e soltar nativo do HTML)
components/sprint/       ESQUELETO: SprintFields, BacklogPicker, SprintResumo
pages/                   uma página por rota (inclui Login e Cadastro)
```

### Conceitos de formulário usados

- Inputs **controlados** (`value` + `onChange`) e um único `handleChange` usando o `name` do campo
- Select do shadcn controlado (`value` + `onValueChange`), com valor "sentinela" para "sem responsável"
- Validação no cliente, com erro por campo (`aria-invalid`) que some quando o campo é corrigido
- Erros vindos da API (ex.: email duplicado → 409) mostrados no próprio formulário
- Estado `enviando` para desabilitar o botão durante o envio
- O mesmo formulário serve para criar e editar (`valoresIniciais` + `key` para reiniciar o estado)
- Atualização otimista ao mover um card (volta ao estado anterior se a API falhar)

## Exercício: tela "Nova sprint"

`web/src/pages/NovaSprint.jsx` e `web/src/components/sprint/*` têm só a estrutura visual
(sem estado, sem chamadas à API). O roteiro está nos comentários `TODO (aula)`:

1. Estado do formulário (`useState`) e campos controlados
2. Buscar o backlog: `api.tarefas.listar({ status: 'backlog' })`
3. Validação no front (nome, datas, fim ≥ início)
4. Criar o service `api.sprints.criar` em `lib/api.js` → `POST /api/sprints`
5. Enviar, tratar "enviando" e erros da API (ex.: 409 — período conflita com outra sprint)
6. Navegar para `/?sprint=<id>` após criar
7. Resumo com valores derivados (duração, total e prioridades das tarefas escolhidas).
   O **esforço da sprint já vem pronto** no `<SprintResumo>` (via `lib/esforco.js`): basta passar
   `tarefasSelecionadas`. O service `api.sprints.listar` também já existe.

## Regras de sprint

- Uma sprint vai de `data_inicio` até `data_fim` (inclusive) e **não pode ter dias em comum** com outra.
- Situação calculada pela data de hoje: `planejada`, `ativa` ou `encerrada`.
- **Tarefa no Backlog nunca tem sprint.** Ao entrar numa sprint ela sai do Backlog (vai para
  "Sprint"); ao voltar para o Backlog ela sai da sprint.
- No quadro, com uma sprint selecionada, a API devolve **só as tarefas dela + o Backlog completo**.
  Mover um card do Backlog com uma sprint selecionada coloca a tarefa nessa sprint.
- **Esforço:** cada tarefa tem um esforço estimado de `1, 2, 4, 6 ou 8` pontos (ou vazio = não estimado).
  O esforço da sprint é a soma das tarefas dela: a API devolve `esforco_total`, `esforco_concluido`
  e `tarefas_sem_estimativa`, e o quadro recalcula o progresso na hora quando um card é movido.
- A listagem do quadro não traz os comentários (só `total_comentarios`), para ficar mais leve.
- Entradas e saídas de sprint aparecem no histórico da tarefa.

## API

Autenticação por token: `POST /api/auth/login` devolve `{ token, usuario }` e as demais
rotas exigem o header `Authorization: Bearer <token>`. As senhas são guardadas com hash
(`scrypt`). Quem cria tarefas e comentários é sempre o usuário do token.

| Método | Rota                                   | Corpo                                                     |
| ------ | -------------------------------------- | --------------------------------------------------------- |
| POST   | `/api/auth/cadastro`                   | `{ nome, email, senha }` → `{ token, usuario }`           |
| POST   | `/api/auth/login`                      | `{ email, senha }` → `{ token, usuario }`                 |
| GET    | `/api/auth/eu`                         | usuário do token                                          |
| POST   | `/api/auth/logout`                     |                                                           |
| GET    | `/api/usuarios`                        |                                                           |
| GET    | `/api/tarefas?sprint_id=&status=&responsavel_id=` | com `sprint_id`: tarefas da sprint + Backlog completo |
| GET    | `/api/tarefas/:id`                     |                                                           |
| GET    | `/api/tarefas/:id/historico`           | log de eventos, do mais recente ao mais antigo            |
| POST   | `/api/tarefas`                         | `{ titulo, descricao, prioridade, esforco, status, responsavel_id, sprint_id }` |
| PUT    | `/api/tarefas/:id`                     | qualquer campo acima                                      |
| PATCH  | `/api/tarefas/:id/status`              | `{ status, sprint_id? }` — mover entre colunas            |
| DELETE | `/api/tarefas/:id`                     |                                                           |
| GET    | `/api/tarefas/:id/comentarios`         |                                                           |
| POST   | `/api/tarefas/:id/comentarios`         | `{ texto }`                                               |
| DELETE | `/api/comentarios/:id`                 | só o autor pode excluir                                   |
| GET    | `/api/sprints?situacao=`               | lista (com `situacao`, `total_tarefas`, `tarefas_concluidas`) |
| GET    | `/api/sprints/ativa`                   | sprint de hoje (404 se não houver)                        |
| GET    | `/api/sprints/:id`                     | sprint + tarefas resumidas                                |
| POST   | `/api/sprints`                         | `{ nome, objetivo, data_inicio, data_fim, tarefa_ids }`   |
| PUT    | `/api/sprints/:id`                     | `{ nome, objetivo, data_inicio, data_fim }`               |
| DELETE | `/api/sprints/:id`                     | tarefas não concluídas voltam ao Backlog                  |
| POST   | `/api/sprints/:id/tarefas`             | `{ tarefa_ids }` — adiciona tarefas                       |
| DELETE | `/api/sprints/:id/tarefas/:tarefaId`   | tira a tarefa da sprint (volta ao Backlog)                |

- **status:** `backlog`, `sprint`, `em_andamento`, `testes`, `concluido`
- **prioridade:** `baixa`, `media`, `alta`, `urgente`
- **esforco:** `1`, `2`, `4`, `6`, `8` ou `null` (não estimado)
- **histórico (`tarefa_eventos`):** `criada`, `editada` (com o que mudou), `status`,
  `comentario_adicionado`, `comentario_removido`, `sprint` — sempre com o usuário e a data
