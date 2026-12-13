import { Router } from 'express'
import db from '../db.js'
import { STATUS_LABELS } from '../constants.js'
import { registrarEvento } from '../historico.js'
import {
  SELECT_SPRINT,
  buscarSprint,
  formatarSprint,
  registrarMudancaSprint,
} from '../sprint.js'

const router = Router()

// ---------- Helpers ----------

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/

function dataValida(texto) {
  if (!REGEX_DATA.test(texto ?? '')) return false
  const data = new Date(`${texto}T00:00:00Z`)
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(texto)
}

function validarSprint({ nome, data_inicio, data_fim, tarefa_ids }) {
  const erros = []
  if (!nome || !String(nome).trim()) erros.push('Nome é obrigatório')
  if (!dataValida(data_inicio)) erros.push('Data de início inválida (use AAAA-MM-DD)')
  if (!dataValida(data_fim)) erros.push('Data de fim inválida (use AAAA-MM-DD)')
  if (dataValida(data_inicio) && dataValida(data_fim) && data_fim < data_inicio) {
    erros.push('A data de fim deve ser igual ou posterior à data de início')
  }
  if (tarefa_ids !== undefined && !Array.isArray(tarefa_ids)) {
    erros.push('tarefa_ids deve ser uma lista de ids')
  }
  return erros
}

// Outra sprint que tenha algum dia em comum com o período informado
function sprintSobreposta(dataInicio, dataFim, ignorarId = null) {
  return db
    .prepare(
      `SELECT id, nome, data_inicio, data_fim FROM sprints
        WHERE data_inicio <= ? AND data_fim >= ? AND id IS NOT ?`
    )
    .get(dataFim, dataInicio, ignorarId)
}

// Coloca tarefas numa sprint. Tarefas que estavam no Backlog vão para a coluna "Sprint".
function adicionarTarefas(sprintId, tarefaIds, usuarioId) {
  const buscar = db.prepare('SELECT id, status, sprint_id FROM tarefas WHERE id = ?')
  const atualizar = db.prepare(
    `UPDATE tarefas SET sprint_id = ?, status = ?, atualizado_em = datetime('now') WHERE id = ?`
  )

  for (const id of tarefaIds) {
    const tarefa = buscar.get(id)
    if (!tarefa) throw Object.assign(new Error(`Tarefa ${id} não encontrada`), { status: 400 })
    if (tarefa.sprint_id === sprintId) continue

    const novoStatus = tarefa.status === 'backlog' ? 'sprint' : tarefa.status
    atualizar.run(sprintId, novoStatus, id)

    registrarMudancaSprint(id, usuarioId, tarefa.sprint_id, sprintId)
    if (novoStatus !== tarefa.status) {
      registrarEvento(
        id,
        usuarioId,
        'status',
        `Moveu de ${STATUS_LABELS[tarefa.status]} para ${STATUS_LABELS[novoStatus]}`
      )
    }
  }
}

// Tira uma tarefa da sprint: volta para o Backlog (a menos que já esteja concluída)
function removerTarefa(tarefa, usuarioId) {
  const novoStatus = tarefa.status === 'concluido' ? 'concluido' : 'backlog'
  db.prepare(
    `UPDATE tarefas SET sprint_id = NULL, status = ?, atualizado_em = datetime('now') WHERE id = ?`
  ).run(novoStatus, tarefa.id)

  registrarMudancaSprint(tarefa.id, usuarioId, tarefa.sprint_id, null)
  if (novoStatus !== tarefa.status) {
    registrarEvento(
      tarefa.id,
      usuarioId,
      'status',
      `Moveu de ${STATUS_LABELS[tarefa.status]} para ${STATUS_LABELS[novoStatus]}`
    )
  }
}

function listarTarefasDaSprint(sprintId) {
  return db
    .prepare(
      `SELECT t.id, t.titulo, t.status, t.prioridade, t.esforco, u.nome AS responsavel_nome
         FROM tarefas t
         LEFT JOIN usuarios u ON u.id = t.responsavel_id
        WHERE t.sprint_id = ?
        ORDER BY t.id`
    )
    .all(sprintId)
}

// Erros lançados dentro das transações com `status` viram resposta HTTP
function responderErro(res, err) {
  if (err.status) return res.status(err.status).json({ erro: err.message })
  throw err
}

// ---------- Rotas ----------

// GET /api/sprints?situacao=ativa
router.get('/', (req, res) => {
  const { situacao } = req.query
  const rows = db.prepare(`${SELECT_SPRINT} ORDER BY s.data_inicio DESC`).all()
  const sprints = rows.map(formatarSprint)
  res.json(situacao ? sprints.filter((s) => s.situacao === situacao) : sprints)
})

// GET /api/sprints/ativa  -> a sprint de hoje (ou 404)
router.get('/ativa', (req, res) => {
  const row = db
    .prepare(`${SELECT_SPRINT} WHERE date('now') BETWEEN s.data_inicio AND s.data_fim`)
    .get()
  if (!row) return res.status(404).json({ erro: 'Nenhuma sprint ativa' })
  res.json(formatarSprint(row))
})

// GET /api/sprints/:id  -> sprint + lista resumida das tarefas
router.get('/:id', (req, res) => {
  const sprint = buscarSprint(req.params.id)
  if (!sprint) return res.status(404).json({ erro: 'Sprint não encontrada' })
  res.json({ ...sprint, tarefas: listarTarefasDaSprint(sprint.id) })
})

// POST /api/sprints  { nome, objetivo, data_inicio, data_fim, tarefa_ids: [1, 2] }
router.post('/', (req, res) => {
  const erros = validarSprint(req.body)
  if (erros.length) return res.status(400).json({ erros })

  const { nome, objetivo = null, data_inicio, data_fim, tarefa_ids = [] } = req.body

  const conflito = sprintSobreposta(data_inicio, data_fim)
  if (conflito) {
    return res.status(409).json({
      erro: `O período conflita com a ${conflito.nome} (${conflito.data_inicio} a ${conflito.data_fim})`,
    })
  }

  try {
    const id = db.transaction(() => {
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO sprints (nome, objetivo, data_inicio, data_fim, criado_por_id)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(String(nome).trim(), objetivo?.trim() || null, data_inicio, data_fim, req.usuario.id)

      adicionarTarefas(lastInsertRowid, tarefa_ids.map(Number), req.usuario.id)
      return lastInsertRowid
    })()

    res.status(201).json({ ...buscarSprint(id), tarefas: listarTarefasDaSprint(id) })
  } catch (err) {
    responderErro(res, err)
  }
})

// PUT /api/sprints/:id  { nome, objetivo, data_inicio, data_fim }
router.put('/:id', (req, res) => {
  const atual = db.prepare('SELECT * FROM sprints WHERE id = ?').get(req.params.id)
  if (!atual) return res.status(404).json({ erro: 'Sprint não encontrada' })

  const dados = { ...atual, ...req.body }
  const erros = validarSprint(dados)
  if (erros.length) return res.status(400).json({ erros })

  const conflito = sprintSobreposta(dados.data_inicio, dados.data_fim, atual.id)
  if (conflito) {
    return res.status(409).json({
      erro: `O período conflita com a ${conflito.nome} (${conflito.data_inicio} a ${conflito.data_fim})`,
    })
  }

  db.prepare(
    'UPDATE sprints SET nome = ?, objetivo = ?, data_inicio = ?, data_fim = ? WHERE id = ?'
  ).run(
    String(dados.nome).trim(),
    dados.objetivo?.trim() || null,
    dados.data_inicio,
    dados.data_fim,
    atual.id
  )

  res.json(buscarSprint(atual.id))
})

// DELETE /api/sprints/:id  -> tarefas não concluídas voltam para o Backlog
router.delete('/:id', (req, res) => {
  const sprint = db.prepare('SELECT id FROM sprints WHERE id = ?').get(req.params.id)
  if (!sprint) return res.status(404).json({ erro: 'Sprint não encontrada' })

  db.transaction(() => {
    const tarefas = db.prepare('SELECT * FROM tarefas WHERE sprint_id = ?').all(sprint.id)
    tarefas.forEach((t) => removerTarefa(t, req.usuario.id))
    db.prepare('DELETE FROM sprints WHERE id = ?').run(sprint.id)
  })()

  res.status(204).end()
})

// POST /api/sprints/:id/tarefas  { tarefa_ids: [1, 2] }  -> adiciona tarefas à sprint
router.post('/:id/tarefas', (req, res) => {
  const sprint = db.prepare('SELECT id FROM sprints WHERE id = ?').get(req.params.id)
  if (!sprint) return res.status(404).json({ erro: 'Sprint não encontrada' })

  const { tarefa_ids } = req.body
  if (!Array.isArray(tarefa_ids) || tarefa_ids.length === 0) {
    return res.status(400).json({ erro: 'Informe tarefa_ids (lista de ids)' })
  }

  try {
    db.transaction(() => adicionarTarefas(sprint.id, tarefa_ids.map(Number), req.usuario.id))()
    res.json({ ...buscarSprint(sprint.id), tarefas: listarTarefasDaSprint(sprint.id) })
  } catch (err) {
    responderErro(res, err)
  }
})

// DELETE /api/sprints/:id/tarefas/:tarefaId  -> tira a tarefa da sprint
router.delete('/:id/tarefas/:tarefaId', (req, res) => {
  const tarefa = db
    .prepare('SELECT * FROM tarefas WHERE id = ? AND sprint_id = ?')
    .get(req.params.tarefaId, req.params.id)
  if (!tarefa) return res.status(404).json({ erro: 'Tarefa não está nesta sprint' })

  db.transaction(() => removerTarefa(tarefa, req.usuario.id))()
  res.status(204).end()
})

export default router
