import db from './db.js'
import { urlFoto } from './fotos.js'

// Tipos de evento: criada, editada, status, comentario_adicionado, comentario_removido
export function registrarEvento(tarefaId, usuarioId, tipo, descricao) {
  db.prepare(
    'INSERT INTO tarefa_eventos (tarefa_id, usuario_id, tipo, descricao) VALUES (?, ?, ?, ?)'
  ).run(tarefaId, usuarioId, tipo, descricao)
}

export function listarEventos(tarefaId) {
  return db
    .prepare(
      `SELECT e.id, e.tipo, e.descricao, e.criado_em, u.id AS usuario_id, u.nome AS usuario_nome,
              u.foto AS usuario_foto
         FROM tarefa_eventos e
         JOIN usuarios u ON u.id = e.usuario_id
        WHERE e.tarefa_id = ?
        ORDER BY e.criado_em DESC, e.id DESC`
    )
    .all(tarefaId)
    .map((e) => ({
      id: e.id,
      tipo: e.tipo,
      descricao: e.descricao,
      criado_em: e.criado_em,
      usuario: { id: e.usuario_id, nome: e.usuario_nome, foto_url: urlFoto(e.usuario_foto) },
    }))
}
