import { Router } from 'express'
import db from '../db.js'
import { registrarEvento } from '../historico.js'

const router = Router()

// DELETE /api/comentarios/:id  (só o autor pode excluir)
router.delete('/:id', (req, res) => {
  const comentario = db.prepare('SELECT * FROM comentarios WHERE id = ?').get(req.params.id)
  if (!comentario) return res.status(404).json({ erro: 'Comentário não encontrado' })
  if (comentario.autor_id !== req.usuario.id) {
    return res.status(403).json({ erro: 'Você só pode excluir seus próprios comentários' })
  }

  db.transaction(() => {
    db.prepare('DELETE FROM comentarios WHERE id = ?').run(comentario.id)
    registrarEvento(comentario.tarefa_id, req.usuario.id, 'comentario_removido', 'Removeu um comentário')
  })()

  res.status(204).end()
})

export default router
