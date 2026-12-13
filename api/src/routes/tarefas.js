import { Router } from 'express'
import db from '../db.js'
import { ESFORCOS, PRIORIDADES, PRIORIDADE_LABELS, STATUS, STATUS_LABELS } from '../constants.js'
import { urlFoto } from '../fotos.js'
import { listarEventos, registrarEvento } from '../historico.js'
import {
  nomeSprint,
  registrarMudancaSprint,
  sprintExiste,
  sprintParaStatus,
} from '../sprint.js'

const router = Router()

// ---------- Helpers ----------

const SELECT_TAREFA = `
  SELECT t.*,
         r.nome AS responsavel_nome, r.email AS responsavel_email, r.foto AS responsavel_foto,
         c.nome AS criado_por_nome,  c.email AS criado_por_email,  c.foto AS criado_por_foto,
         s.nome AS sprint_nome,
         (SELECT COUNT(*) FROM comentarios cm WHERE cm.tarefa_id = t.id) AS total_comentarios
    FROM tarefas t
    LEFT JOIN usuarios r ON r.id = t.responsavel_id
    JOIN usuarios c      ON c.id = t.criado_por_id
    LEFT JOIN sprints s  ON s.id = t.sprint_id
`

const SELECT_COMENTARIOS = `
  SELECT cm.id, cm.texto, cm.criado_em,
         u.id AS autor_id, u.nome AS autor_nome, u.foto AS autor_foto
    FROM comentarios cm
    JOIN usuarios u ON u.id = cm.autor_id
   WHERE cm.tarefa_id = ?
   ORDER BY cm.criado_em, cm.id
`

function buscarComentarios(tarefaId) {
  return db
    .prepare(SELECT_COMENTARIOS)
    .all(tarefaId)
    .map((c) => ({
      id: c.id,
      texto: c.texto,
      criado_em: c.criado_em,
      autor: { id: c.autor_id, nome: c.autor_nome, foto_url: urlFoto(c.autor_foto) },
    }))
}

// Converte a linha "achatada" do SQL no formato que o front espera.
// Na listagem (quadro) os comentários NÃO vêm, só o total — resposta mais leve.
function formatarTarefa(row, { comComentarios = false } = {}) {
  const tarefa = {
    id: row.id,
    titulo: row.titulo,
    descricao: row.descricao,
    prioridade: row.prioridade,
    esforco: row.esforco,
    status: row.status,
    responsavel: row.responsavel_id
      ? {
          id: row.responsavel_id,
          nome: row.responsavel_nome,
          email: row.responsavel_email,
          foto_url: urlFoto(row.responsavel_foto),
        }
      : null,
    sprint: row.sprint_id ? { id: row.sprint_id, nome: row.sprint_nome } : null,
    criado_por: {
      id: row.criado_por_id,
      nome: row.criado_por_nome,
      email: row.criado_por_email,
      foto_url: urlFoto(row.criado_por_foto),
    },
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
    total_comentarios: row.total_comentarios,
  }
  if (comComentarios) tarefa.comentarios = buscarComentarios(row.id)
  return tarefa
}

function buscarTarefa(id) {
  const row = db.prepare(`${SELECT_TAREFA} WHERE t.id = ?`).get(id)
  return row ? formatarTarefa(row, { comComentarios: true }) : null
}

function nomeUsuario(id) {
  if (!id) return 'ninguém'
  return db.prepare('SELECT nome FROM usuarios WHERE id = ?').get(id)?.nome ?? `#${id}`
}

function usuarioExiste(id) {
  return !!db.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(id)
}

// Esforço vem do front como número, string ou vazio → número ou null
function normalizarEsforco(valor) {
  return valor === undefined || valor === null || valor === '' ? null : Number(valor)
}

function textoEsforco(esforco) {
  return esforco ? `${esforco} pts` : 'não estimado'
}

function textoStatus(de, para) {
  return `Moveu de ${STATUS_LABELS[de]} para ${STATUS_LABELS[para]}`
}

function validarTarefa(
  { titulo, prioridade, status, esforco, responsavel_id, sprint_id },
  { parcial = false } = {}
) {
  const erros = []
  if (!parcial || titulo !== undefined) {
    if (!titulo || !String(titulo).trim()) erros.push('Título é obrigatório')
  }
  if (prioridade !== undefined && !PRIORIDADES.includes(prioridade)) {
    erros.push(`Prioridade inválida. Use: ${PRIORIDADES.join(', ')}`)
  }
  const pontos = normalizarEsforco(esforco)
  if (pontos !== null && !ESFORCOS.includes(pontos)) {
    erros.push(`Esforço inválido. Use: ${ESFORCOS.join(', ')} (ou vazio para não estimado)`)
  }
  if (status !== undefined && !STATUS.includes(status)) {
    erros.push(`Status inválido. Use: ${STATUS.join(', ')}`)
  }
  if (responsavel_id && !usuarioExiste(responsavel_id)) {
    erros.push('Responsável não encontrado')
  }
  if (sprint_id && !sprintExiste(sprint_id)) {
    erros.push('Sprint não encontrada')
  }
  return erros
}

// ---------- Rotas ----------
// Todas exigem login: o usuário logado está em req.usuario

// GET /api/tarefas?sprint_id=2&responsavel_id=1&status=sprint
// Com sprint_id: tarefas da sprint + o Backlog COMPLETO (backlog não pertence a sprint)
router.get('/', (req, res) => {
  const { status, responsavel_id, sprint_id } = req.query
  const filtros = []
  const params = []

  if (sprint_id) {
    filtros.push("(t.sprint_id = ? OR t.status = 'backlog')")
    params.push(sprint_id)
  }
  if (status) {
    filtros.push('t.status = ?')
    params.push(status)
  }
  if (responsavel_id) {
    filtros.push('t.responsavel_id = ?')
    params.push(responsavel_id)
  }

  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : ''
  const rows = db.prepare(`${SELECT_TAREFA} ${where} ORDER BY t.criado_em DESC, t.id DESC`).all(...params)
  res.json(rows.map((row) => formatarTarefa(row)))
})

// GET /api/tarefas/:id
router.get('/:id', (req, res) => {
  const tarefa = buscarTarefa(req.params.id)
  if (!tarefa) return res.status(404).json({ erro: 'Tarefa não encontrada' })
  res.json(tarefa)
})

// POST /api/tarefas  { titulo, descricao, prioridade, esforco, status, responsavel_id, sprint_id }
// O criador é sempre o usuário logado
router.post('/', (req, res) => {
  const erros = validarTarefa(req.body)
  if (erros.length) return res.status(400).json({ erros })

  const {
    titulo,
    descricao = null,
    prioridade = 'media',
    status = 'backlog',
    responsavel_id = null,
  } = req.body
  const sprintId = sprintParaStatus(status, req.body.sprint_id)
  const esforco = normalizarEsforco(req.body.esforco)

  const criar = db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO tarefas
           (titulo, descricao, prioridade, esforco, status, responsavel_id, sprint_id, criado_por_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        titulo.trim(),
        descricao,
        prioridade,
        esforco,
        status,
        responsavel_id || null,
        sprintId,
        req.usuario.id
      )

    const onde = sprintId ? ` (${nomeSprint(sprintId)})` : ''
    registrarEvento(
      lastInsertRowid,
      req.usuario.id,
      'criada',
      `Criou a tarefa em ${STATUS_LABELS[status]}${onde}`
    )
    return lastInsertRowid
  })

  res.status(201).json(buscarTarefa(criar()))
})

// PUT /api/tarefas/:id  (atualização parcial ou total dos campos editáveis)
router.put('/:id', (req, res) => {
  const atual = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id)
  if (!atual) return res.status(404).json({ erro: 'Tarefa não encontrada' })

  const erros = validarTarefa(req.body, { parcial: true })
  if (erros.length) return res.status(400).json({ erros })

  const novo = { ...atual, ...req.body }
  novo.titulo = String(novo.titulo).trim()
  novo.descricao = novo.descricao || null
  novo.responsavel_id = Number(novo.responsavel_id) || null
  novo.sprint_id = sprintParaStatus(novo.status, novo.sprint_id)
  novo.esforco = normalizarEsforco(novo.esforco)

  // Descobre o que mudou, para registrar no histórico
  const mudancas = []
  if (novo.titulo !== atual.titulo) {
    mudancas.push(`título: "${atual.titulo}" → "${novo.titulo}"`)
  }
  if (novo.descricao !== atual.descricao) mudancas.push('descrição alterada')
  if (novo.prioridade !== atual.prioridade) {
    mudancas.push(
      `prioridade: ${PRIORIDADE_LABELS[atual.prioridade]} → ${PRIORIDADE_LABELS[novo.prioridade]}`
    )
  }
  if (novo.esforco !== atual.esforco) {
    mudancas.push(`esforço: ${textoEsforco(atual.esforco)} → ${textoEsforco(novo.esforco)}`)
  }
  if (novo.responsavel_id !== atual.responsavel_id) {
    mudancas.push(
      `responsável: ${nomeUsuario(atual.responsavel_id)} → ${nomeUsuario(novo.responsavel_id)}`
    )
  }
  const mudouStatus = novo.status !== atual.status
  const mudouSprint = novo.sprint_id !== atual.sprint_id

  if (mudancas.length === 0 && !mudouStatus && !mudouSprint) {
    return res.json(buscarTarefa(atual.id))
  }

  db.transaction(() => {
    db.prepare(
      `UPDATE tarefas
          SET titulo = ?, descricao = ?, prioridade = ?, esforco = ?, status = ?,
              responsavel_id = ?, sprint_id = ?, atualizado_em = datetime('now')
        WHERE id = ?`
    ).run(
      novo.titulo,
      novo.descricao,
      novo.prioridade,
      novo.esforco,
      novo.status,
      novo.responsavel_id,
      novo.sprint_id,
      atual.id
    )

    if (mudancas.length) {
      registrarEvento(atual.id, req.usuario.id, 'editada', `Editou ${mudancas.join('; ')}`)
    }
    if (mudouStatus) {
      registrarEvento(atual.id, req.usuario.id, 'status', textoStatus(atual.status, novo.status))
    }
    registrarMudancaSprint(atual.id, req.usuario.id, atual.sprint_id, novo.sprint_id)
  })()

  res.json(buscarTarefa(atual.id))
})

// PATCH /api/tarefas/:id/status  { status, sprint_id? }  -> mover card entre colunas
// sprint_id (opcional): sprint em que a tarefa deve ficar ao sair do Backlog
router.patch('/:id/status', (req, res) => {
  const { status } = req.body
  if (!STATUS.includes(status)) {
    return res.status(400).json({ erro: `Status inválido. Use: ${STATUS.join(', ')}` })
  }

  const atual = db.prepare('SELECT * FROM tarefas WHERE id = ?').get(req.params.id)
  if (!atual) return res.status(404).json({ erro: 'Tarefa não encontrada' })

  if (req.body.sprint_id && !sprintExiste(req.body.sprint_id)) {
    return res.status(400).json({ erro: 'Sprint não encontrada' })
  }
  const sprintId = sprintParaStatus(status, req.body.sprint_id ?? atual.sprint_id)

  if (atual.status !== status || atual.sprint_id !== sprintId) {
    db.transaction(() => {
      db.prepare(
        `UPDATE tarefas SET status = ?, sprint_id = ?, atualizado_em = datetime('now') WHERE id = ?`
      ).run(status, sprintId, atual.id)

      if (atual.status !== status) {
        registrarEvento(atual.id, req.usuario.id, 'status', textoStatus(atual.status, status))
      }
      registrarMudancaSprint(atual.id, req.usuario.id, atual.sprint_id, sprintId)
    })()
  }

  res.json(buscarTarefa(atual.id))
})

// DELETE /api/tarefas/:id
router.delete('/:id', (req, res) => {
  const { changes } = db.prepare('DELETE FROM tarefas WHERE id = ?').run(req.params.id)
  if (!changes) return res.status(404).json({ erro: 'Tarefa não encontrada' })
  res.status(204).end()
})

// GET /api/tarefas/:id/historico
router.get('/:id/historico', (req, res) => {
  const existe = db.prepare('SELECT id FROM tarefas WHERE id = ?').get(req.params.id)
  if (!existe) return res.status(404).json({ erro: 'Tarefa não encontrada' })
  res.json(listarEventos(req.params.id))
})

// GET /api/tarefas/:id/comentarios
router.get('/:id/comentarios', (req, res) => {
  const existe = db.prepare('SELECT id FROM tarefas WHERE id = ?').get(req.params.id)
  if (!existe) return res.status(404).json({ erro: 'Tarefa não encontrada' })
  res.json(buscarComentarios(req.params.id))
})

// POST /api/tarefas/:id/comentarios  { texto }  -> autor = usuário logado
router.post('/:id/comentarios', (req, res) => {
  const texto = String(req.body.texto ?? '').trim()
  if (!texto) return res.status(400).json({ erro: 'Texto é obrigatório' })

  const existe = db.prepare('SELECT id FROM tarefas WHERE id = ?').get(req.params.id)
  if (!existe) return res.status(404).json({ erro: 'Tarefa não encontrada' })

  const id = db.transaction(() => {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO comentarios (tarefa_id, autor_id, texto) VALUES (?, ?, ?)')
      .run(existe.id, req.usuario.id, texto)

    const resumo = texto.length > 60 ? `${texto.slice(0, 60)}…` : texto
    registrarEvento(existe.id, req.usuario.id, 'comentario_adicionado', `Comentou: "${resumo}"`)
    return lastInsertRowid
  })()

  res.status(201).json(buscarComentarios(existe.id).find((c) => c.id === id))
})

export default router
