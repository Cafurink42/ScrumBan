import { Router } from 'express'
import db from '../db.js'
import { autenticar } from '../autenticar.js'
import { urlFoto } from '../fotos.js'
import { gerarHash, gerarToken, verificarSenha } from '../senha.js'

const router = Router()
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function criarSessao(usuario) {
  const token = gerarToken()
  db.prepare('INSERT INTO sessoes (token, usuario_id) VALUES (?, ?)').run(token, usuario.id)
  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, foto_url: urlFoto(usuario.foto) },
  }
}

// POST /api/auth/cadastro  { nome, email, senha }
router.post('/cadastro', (req, res) => {
  const nome = String(req.body.nome ?? '').trim()
  const email = String(req.body.email ?? '').trim().toLowerCase()
  const senha = String(req.body.senha ?? '')

  const erros = []
  if (!nome) erros.push('Nome é obrigatório')
  if (!REGEX_EMAIL.test(email)) erros.push('Email inválido')
  if (senha.length < 2) erros.push('A senha precisa ter pelo menos 2 caracteres')
  if (erros.length) return res.status(400).json({ erros })

  try {
    const { lastInsertRowid } = db
      .prepare('INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)')
      .run(nome, email, gerarHash(senha))
    res.status(201).json(criarSessao({ id: lastInsertRowid, nome, email }))
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ erro: 'Email já cadastrado' })
    }
    throw err
  }
})

// POST /api/auth/login  { email, senha }
router.post('/login', (req, res) => {
  const email = String(req.body.email ?? '').trim().toLowerCase()
  const senha = String(req.body.senha ?? '')

  const usuario = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email)
  if (!usuario || !verificarSenha(senha, usuario.senha_hash)) {
    return res.status(401).json({ erro: 'Email ou senha inválidos' })
  }

  res.json(criarSessao(usuario))
})

// GET /api/auth/eu  -> usuário do token atual
router.get('/eu', autenticar, (req, res) => {
  res.json(req.usuario)
})

// POST /api/auth/logout
router.post('/logout', autenticar, (req, res) => {
  db.prepare('DELETE FROM sessoes WHERE token = ?').run(req.token)
  res.status(204).end()
})

export default router
