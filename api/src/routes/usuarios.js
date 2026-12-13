import express, { Router } from 'express'
import db from '../db.js'
import {
  TAMANHO_MAXIMO,
  TIPOS_ACEITOS,
  detectarExtensao,
  removerFoto,
  salvarFoto,
  urlFoto,
} from '../fotos.js'

const router = Router()

// Nunca devolver senha_hash!
const CAMPOS = 'id, nome, email, foto, criado_em'

function formatarUsuario(row) {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    foto_url: urlFoto(row.foto),
    criado_em: row.criado_em,
  }
}

function buscarUsuario(id) {
  const row = db.prepare(`SELECT ${CAMPOS} FROM usuarios WHERE id = ?`).get(id)
  return row ? formatarUsuario(row) : null
}

// GET /api/usuarios
router.get('/', (req, res) => {
  const usuarios = db.prepare(`SELECT ${CAMPOS} FROM usuarios ORDER BY nome`).all()
  res.json(usuarios.map(formatarUsuario))
})

// Lê o corpo da requisição como binário (a própria imagem), até 2 MB.
// Erros do leitor (ex.: arquivo grande demais) viram respostas JSON amigáveis.
const lerImagem = (req, res, next) => {
  express.raw({ type: TIPOS_ACEITOS, limit: TAMANHO_MAXIMO })(req, res, (err) => {
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ erro: 'A imagem pode ter no máximo 2 MB' })
    }
    next(err)
  })
}

// PUT /api/usuarios/eu/foto
// Corpo: o arquivo da imagem (binário), com Content-Type image/png | image/jpeg | image/webp | image/gif
// Exemplo: fetch('/api/usuarios/eu/foto', { method: 'PUT', headers: { 'Content-Type': file.type }, body: file })
router.put('/eu/foto', lerImagem, (req, res) => {
  if (!TIPOS_ACEITOS.includes(req.headers['content-type'])) {
    return res.status(415).json({ erro: 'Envie uma imagem PNG, JPG, WEBP ou GIF' })
  }
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).json({ erro: 'Nenhuma imagem enviada' })
  }

  const extensao = detectarExtensao(req.body)
  if (!extensao) {
    return res.status(400).json({ erro: 'O arquivo enviado não é uma imagem válida' })
  }

  const anterior = db.prepare('SELECT foto FROM usuarios WHERE id = ?').get(req.usuario.id)?.foto
  const arquivo = salvarFoto(req.usuario.id, req.body, extensao)
  db.prepare('UPDATE usuarios SET foto = ? WHERE id = ?').run(arquivo, req.usuario.id)
  removerFoto(anterior)

  res.json(buscarUsuario(req.usuario.id))
})

// DELETE /api/usuarios/eu/foto  -> volta a mostrar as iniciais
router.delete('/eu/foto', (req, res) => {
  const anterior = db.prepare('SELECT foto FROM usuarios WHERE id = ?').get(req.usuario.id)?.foto
  db.prepare('UPDATE usuarios SET foto = NULL WHERE id = ?').run(req.usuario.id)
  removerFoto(anterior)
  res.json(buscarUsuario(req.usuario.id))
})

// GET /api/usuarios/:id
router.get('/:id', (req, res) => {
  const usuario = buscarUsuario(req.params.id)
  if (!usuario) return res.status(404).json({ erro: 'Usuário não encontrado' })
  res.json(usuario)
})

// Para criar usuários, use POST /api/auth/cadastro

export default router
