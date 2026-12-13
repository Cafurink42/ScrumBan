import db from './db.js'
import { urlFoto } from './fotos.js'
import { registrarEvento } from './historico.js'

// ---------- Regras de negócio da sprint ----------
//
// - Uma sprint vai de data_inicio até data_fim (inclusive) e não pode se sobrepor a outra.
// - Situação (calculada pela data de hoje): planejada | ativa | encerrada.
// - Esforço da sprint = soma do esforço das tarefas dela (calculado na consulta).
// - Tarefa no Backlog NUNCA pertence a uma sprint (sprint_id = null).
//   Ao ser colocada numa sprint, sai do Backlog; ao voltar ao Backlog, sai da sprint.

export const SELECT_SPRINT = `
  SELECT s.*,
         CASE
           WHEN date('now') < s.data_inicio THEN 'planejada'
           WHEN date('now') > s.data_fim    THEN 'encerrada'
           ELSE 'ativa'
         END AS situacao,
         (SELECT COUNT(*) FROM tarefas t WHERE t.sprint_id = s.id) AS total_tarefas,
         (SELECT COUNT(*) FROM tarefas t WHERE t.sprint_id = s.id AND t.status = 'concluido')
           AS tarefas_concluidas,
         (SELECT COALESCE(SUM(t.esforco), 0) FROM tarefas t WHERE t.sprint_id = s.id)
           AS esforco_total,
         (SELECT COALESCE(SUM(t.esforco), 0) FROM tarefas t
           WHERE t.sprint_id = s.id AND t.status = 'concluido') AS esforco_concluido,
         (SELECT COUNT(*) FROM tarefas t WHERE t.sprint_id = s.id AND t.esforco IS NULL)
           AS tarefas_sem_estimativa,
         u.nome AS criado_por_nome, u.foto AS criado_por_foto
    FROM sprints s
    JOIN usuarios u ON u.id = s.criado_por_id
`

export function formatarSprint(row) {
  return {
    id: row.id,
    nome: row.nome,
    objetivo: row.objetivo,
    data_inicio: row.data_inicio,
    data_fim: row.data_fim,
    situacao: row.situacao,
    total_tarefas: row.total_tarefas,
    tarefas_concluidas: row.tarefas_concluidas,
    esforco_total: row.esforco_total,
    esforco_concluido: row.esforco_concluido,
    tarefas_sem_estimativa: row.tarefas_sem_estimativa,
    criado_por: { id: row.criado_por_id, nome: row.criado_por_nome, foto_url: urlFoto(row.criado_por_foto) },
    criado_em: row.criado_em,
  }
}

export function buscarSprint(id) {
  const row = db.prepare(`${SELECT_SPRINT} WHERE s.id = ?`).get(id)
  return row ? formatarSprint(row) : null
}

export function nomeSprint(id) {
  if (!id) return 'nenhuma'
  return db.prepare('SELECT nome FROM sprints WHERE id = ?').get(id)?.nome ?? `#${id}`
}

export function sprintExiste(id) {
  return !!db.prepare('SELECT 1 FROM sprints WHERE id = ?').get(id)
}

// Aplica a regra "Backlog não tem sprint"
export function sprintParaStatus(status, sprintId) {
  return status === 'backlog' ? null : Number(sprintId) || null
}

// Registra no histórico da tarefa a entrada/saída de uma sprint
export function registrarMudancaSprint(tarefaId, usuarioId, de, para) {
  if (de === para) return
  const descricao = para
    ? de
      ? `Moveu da ${nomeSprint(de)} para a ${nomeSprint(para)}`
      : `Adicionou à ${nomeSprint(para)}`
    : `Removeu da ${nomeSprint(de)}`
  registrarEvento(tarefaId, usuarioId, 'sprint', descricao)
}
