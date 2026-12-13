import db from './db.js'
import { urlFoto } from './fotos.js'

const DIAS_VALIDADE = 7

// Middleware: exige o header "Authorization: Bearer <token>"
// e coloca o usuário logado em req.usuario
export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ')
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Faça login para continuar' })
  }

  const usuario = db
    .prepare(
      `SELECT u.id, u.nome, u.email, u.foto
         FROM sessoes s
         JOIN usuarios u ON u.id = s.usuario_id
        WHERE s.token = ?
          AND s.criado_em > datetime('now', ?)`
    )
    .get(token, `-${DIAS_VALIDADE} days`)

  if (!usuario) {
    return res.status(401).json({ erro: 'Sessão expirada. Faça login novamente' })
  }

  req.usuario = { id: usuario.id, nome: usuario.nome, email: usuario.email, foto_url: urlFoto(usuario.foto) }
  req.token = token
  next()
}
