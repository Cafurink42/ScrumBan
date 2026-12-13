import Database from 'better-sqlite3'
import path from 'node:path'

const dbPath = process.env.DB_PATH || path.resolve(import.meta.dirname, '..', 'kanban.db')

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nome       TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE,
    senha_hash TEXT,
    foto       TEXT,                     -- nome do arquivo da foto (pasta uploads/)
    criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Sessões de login: o token é enviado pelo front no header Authorization
  CREATE TABLE IF NOT EXISTS sessoes (
    token      TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Sprint: um período (data_inicio até data_fim) com um conjunto de tarefas
  CREATE TABLE IF NOT EXISTS sprints (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nome          TEXT NOT NULL,
    objetivo      TEXT,
    data_inicio   TEXT NOT NULL,              -- 'YYYY-MM-DD'
    data_fim      TEXT NOT NULL,              -- 'YYYY-MM-DD'
    criado_por_id INTEGER NOT NULL REFERENCES usuarios(id),
    criado_em     TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (data_fim >= data_inicio)
  );

  CREATE TABLE IF NOT EXISTS tarefas (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo         TEXT NOT NULL,
    descricao      TEXT,
    prioridade     TEXT NOT NULL DEFAULT 'media'
                   CHECK (prioridade IN ('baixa', 'media', 'alta', 'urgente')),
    status         TEXT NOT NULL DEFAULT 'backlog'
                   CHECK (status IN ('backlog', 'sprint', 'em_andamento', 'testes', 'concluido')),
    esforco        INTEGER CHECK (esforco IN (1, 2, 4, 6, 8)), -- pontos; NULL = não estimado
    responsavel_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    sprint_id      INTEGER REFERENCES sprints(id) ON DELETE SET NULL,
    criado_por_id  INTEGER NOT NULL REFERENCES usuarios(id),
    criado_em      TEXT NOT NULL DEFAULT (datetime('now')),
    atualizado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS comentarios (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id INTEGER NOT NULL REFERENCES tarefas(id) ON DELETE CASCADE,
    autor_id  INTEGER NOT NULL REFERENCES usuarios(id),
    texto     TEXT NOT NULL,
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Histórico (log) de tudo que acontece com cada tarefa
  CREATE TABLE IF NOT EXISTS tarefa_eventos (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id  INTEGER NOT NULL REFERENCES tarefas(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    tipo       TEXT NOT NULL,
    descricao  TEXT NOT NULL,
    criado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );
`)

// ---------- Migrações (bancos criados por versões anteriores) ----------
function temColuna(tabela, coluna) {
  return db.prepare(`PRAGMA table_info(${tabela})`).all().some((c) => c.name === coluna)
}

if (!temColuna('usuarios', 'senha_hash')) {
  db.exec('ALTER TABLE usuarios ADD COLUMN senha_hash TEXT')
}
if (!temColuna('usuarios', 'foto')) {
  db.exec('ALTER TABLE usuarios ADD COLUMN foto TEXT')
}
if (!temColuna('tarefas', 'esforco')) {
  db.exec('ALTER TABLE tarefas ADD COLUMN esforco INTEGER CHECK (esforco IN (1, 2, 4, 6, 8))')
}
if (!temColuna('tarefas', 'sprint_id')) {
  db.exec('ALTER TABLE tarefas ADD COLUMN sprint_id INTEGER REFERENCES sprints(id) ON DELETE SET NULL')
}

export default db
