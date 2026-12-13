import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

// ---------- Fotos de perfil ----------
//
// Os arquivos ficam no disco, numa pasta "uploads" ao lado do banco:
//  - sem Docker: api/uploads
//  - no Docker:  /data/uploads (mesmo volume do banco, então não se perdem)
// No banco guardamos só o NOME do arquivo (coluna usuarios.foto).
// O navegador busca a imagem em /api/uploads/<arquivo> (rota pública, ver server.js).

const pastaBanco = process.env.DB_PATH
  ? path.dirname(process.env.DB_PATH)
  : path.resolve(import.meta.dirname, '..')

export const PASTA_UPLOADS = process.env.UPLOADS_DIR || path.join(pastaBanco, 'uploads')
fs.mkdirSync(PASTA_UPLOADS, { recursive: true })

export const TAMANHO_MAXIMO = 2 * 1024 * 1024 // 2 MB
export const TIPOS_ACEITOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

// Confere os primeiros bytes do arquivo ("assinatura"), em vez de confiar só
// no Content-Type que o cliente mandou. Retorna a extensão ou null.
export function detectarExtensao(buffer) {
  const inicio = (bytes) => bytes.every((b, i) => buffer[i] === b)
  if (inicio([0x89, 0x50, 0x4e, 0x47])) return 'png'
  if (inicio([0xff, 0xd8, 0xff])) return 'jpg'
  if (inicio([0x47, 0x49, 0x46, 0x38])) return 'gif'
  if (inicio([0x52, 0x49, 0x46, 0x46]) && buffer.subarray(8, 12).toString() === 'WEBP') return 'webp'
  return null
}

// Grava a imagem com um nome aleatório (cada envio gera uma URL nova,
// então o navegador nunca mostra uma foto antiga do cache).
export function salvarFoto(usuarioId, buffer, extensao) {
  const arquivo = `usuario-${usuarioId}-${randomBytes(8).toString('hex')}.${extensao}`
  fs.writeFileSync(path.join(PASTA_UPLOADS, arquivo), buffer)
  return arquivo
}

export function removerFoto(arquivo) {
  if (!arquivo) return
  // path.basename impede apagar algo fora da pasta de uploads
  fs.rmSync(path.join(PASTA_UPLOADS, path.basename(arquivo)), { force: true })
}

export function urlFoto(arquivo) {
  return arquivo ? `/api/uploads/${arquivo}` : null
}
