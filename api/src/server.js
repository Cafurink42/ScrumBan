import express from 'express'
import cors from 'cors'
import path from 'node:path'
import db from './db.js'
import { autenticar } from './autenticar.js'
import { PASTA_UPLOADS } from './fotos.js'
import authRouter from './routes/auth.js'
import usuariosRouter from './routes/usuarios.js'
import tarefasRouter from './routes/tarefas.js'
import comentariosRouter from './routes/comentarios.js'
import sprintsRouter from './routes/sprints.js'

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => res.json({ ok: true }))

// Rotas públicas
app.use('/api/auth', authRouter)

// Fotos de perfil: públicas porque o <img> do navegador não envia o token.
// Os nomes dos arquivos são aleatórios e mudam a cada envio, então dá para
// deixar o navegador guardar em cache por bastante tempo.
app.use(
  '/api/uploads',
  express.static(PASTA_UPLOADS, {
    immutable: true,
    maxAge: '30d',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
)

// Rotas que exigem login
app.use('/api/usuarios', autenticar, usuariosRouter)
app.use('/api/tarefas', autenticar, tarefasRouter)
app.use('/api/comentarios', autenticar, comentariosRouter)
app.use('/api/sprints', autenticar, sprintsRouter)

// ---------- Front-end compilado (só na imagem de produção) ----------
// Com STATIC_DIR definido, o próprio Express entrega o React (pasta dist do Vite).
// Em desenvolvimento a variável fica vazia e o Vite cuida do front.
const PASTA_FRONT = process.env.STATIC_DIR
if (PASTA_FRONT) {
  // Arquivos de /assets têm um hash no nome: podem ficar em cache por muito tempo
  app.use('/assets', express.static(path.join(PASTA_FRONT, 'assets'), { immutable: true, maxAge: '1y' }))
  app.use(express.static(PASTA_FRONT, { index: false }))

  // Qualquer outra rota GET que não seja da API devolve o index.html,
  // para o React Router funcionar ao recarregar a página (ex.: /tarefas/3)
  app.use((req, res, next) => {
    const ehApi = req.path === '/api' || req.path.startsWith('/api/')
    if (ehApi || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
    res.set('Cache-Control', 'no-cache')
    res.sendFile(path.join(PASTA_FRONT, 'index.html'))
  })
}

// 404
app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada' }))

// Erros inesperados
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ erro: 'Erro interno do servidor' })
})

const servidor = app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`)
})

// Encerramento limpo (docker stop / Ctrl+C): para de aceitar conexões e fecha
// o SQLite, que grava o que estiver pendente no arquivo de WAL.
function encerrar(sinal) {
  console.log(`${sinal} recebido, encerrando...`)
  servidor.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 5000).unref()
}
process.on('SIGTERM', encerrar)
process.on('SIGINT', encerrar)
