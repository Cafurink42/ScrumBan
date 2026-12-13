import db from './db.js'
import { STATUS_LABELS } from './constants.js'
import fs from 'node:fs'
import { PASTA_UPLOADS } from './fotos.js'
import { gerarHash } from './senha.js'

const SENHA_PADRAO = '123456'

// Limpa as tabelas e reinicia os IDs
db.exec(`
  DELETE FROM tarefa_eventos;
  DELETE FROM comentarios;
  DELETE FROM sessoes;
  DELETE FROM tarefas;
  DELETE FROM sprints;
  DELETE FROM usuarios;
  DELETE FROM sqlite_sequence;
`)

// Apaga as fotos de perfil antigas (os usuários serão recriados sem foto)
for (const arquivo of fs.readdirSync(PASTA_UPLOADS)) {
  fs.rmSync(`${PASTA_UPLOADS}/${arquivo}`, { force: true })
}

const usuarios = [
  ['Ana Souza', 'ana@exemplo.com'],
  ['Bruno Lima', 'bruno@exemplo.com'],
  ['Carla Mendes', 'carla@exemplo.com'],
  ['Diego Rocha', 'diego@exemplo.com'],
]

// Datas relativas a hoje, para sempre existir uma sprint ativa
function diasAPartirDeHoje(dias) {
  const data = new Date()
  data.setUTCDate(data.getUTCDate() + dias)
  return data.toISOString().slice(0, 10) // 'YYYY-MM-DD'
}

// [nome, objetivo, data_inicio, data_fim, criado_por_id]
const sprints = [
  ['Sprint 1', 'Preparar o ambiente do projeto.', diasAPartirDeHoje(-17), diasAPartirDeHoje(-4), 1],
  ['Sprint 2', 'Cadastros e formulários principais.', diasAPartirDeHoje(-3), diasAPartirDeHoje(10), 1],
  ['Sprint 3', 'Relatórios e melhorias de usabilidade.', diasAPartirDeHoje(11), diasAPartirDeHoje(24), 2],
]

// [titulo, descricao, prioridade, esforco, status, responsavel_id, sprint_id, criado_por_id]
// Tarefas no Backlog nunca têm sprint.
const tarefas = [
  ['Definir paleta de cores', 'Escolher cores primárias e secundárias do sistema.', 'baixa', null, 'backlog', null, null, 1],
  ['Tela de login', 'Criar formulário de login com email e senha.', 'alta', 4, 'backlog', 2, null, 1],
  ['Cadastro de usuários', 'Formulário com nome, email e validações.', 'media', 4, 'sprint', 3, 2, 1],
  ['Filtro por responsável', 'Permitir filtrar o quadro por responsável.', 'baixa', 2, 'sprint', null, 2, 2],
  ['API de tarefas', 'CRUD de tarefas em Express + SQLite.', 'urgente', 8, 'em_andamento', 2, 2, 1],
  ['Formulário de nova tarefa', 'Campos: título, descrição, prioridade, status e responsável.', 'alta', 6, 'em_andamento', 4, 2, 3],
  ['Validação dos formulários', 'Mensagens de erro para campos obrigatórios.', 'media', 2, 'testes', 3, 2, 2],
  ['Setup do projeto', 'Vite + React + shadcn/ui configurados.', 'media', 1, 'concluido', 1, 1, 1],
  ['Relatório de horas', 'Exportar horas por responsável em CSV.', 'media', 6, 'backlog', null, null, 2],
]

// [tarefa_id, autor_id, texto]
const comentarios = [
  [2, 1, 'Lembrar de incluir o link "esqueci minha senha".'],
  [5, 2, 'Rotas de listagem e criação prontas.'],
  [5, 1, 'Falta o endpoint de comentários.'],
  [6, 3, 'Usar os componentes Select do shadcn.'],
  [7, 4, 'Encontrei um bug no campo de email.'],
]

const inserirUsuario = db.prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)')
const inserirSprint = db.prepare(
  `INSERT INTO sprints (nome, objetivo, data_inicio, data_fim, criado_por_id) VALUES (?, ?, ?, ?, ?)`
)
const inserirTarefa = db.prepare(
  `INSERT INTO tarefas (titulo, descricao, prioridade, esforco, status, responsavel_id, sprint_id, criado_por_id)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
)
const inserirComentario = db.prepare(
  'INSERT INTO comentarios (tarefa_id, autor_id, texto) VALUES (?, ?, ?)'
)
const inserirEvento = db.prepare(
  'INSERT INTO tarefa_eventos (tarefa_id, usuario_id, tipo, descricao) VALUES (?, ?, ?, ?)'
)

const seed = db.transaction(() => {
  usuarios.forEach(([nome, email]) => inserirUsuario.run(nome, email, gerarHash(SENHA_PADRAO)))

  sprints.forEach((s) => inserirSprint.run(...s))

  tarefas.forEach((t, i) => {
    inserirTarefa.run(...t)
    const [, , , , status, , sprintId, criadoPor] = t
    const onde = sprintId ? ` (${sprints[sprintId - 1][0]})` : ''
    inserirEvento.run(i + 1, criadoPor, 'criada', `Criou a tarefa em ${STATUS_LABELS[status]}${onde}`)
  })

  comentarios.forEach(([tarefaId, autorId, texto]) => {
    inserirComentario.run(tarefaId, autorId, texto)
    inserirEvento.run(tarefaId, autorId, 'comentario_adicionado', `Comentou: "${texto}"`)
  })
})

seed()
console.log(
  `Seed concluído: ${usuarios.length} usuários, ${sprints.length} sprints, ${tarefas.length} tarefas, ${comentarios.length} comentários.`
)
console.log(`Login: ana@exemplo.com (ou bruno, carla, diego) — senha: ${SENHA_PADRAO}`)
