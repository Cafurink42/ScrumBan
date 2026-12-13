import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

// Nunca guardamos a senha, só um hash com "salt" aleatório: "salt:hash"
export function gerarHash(senha) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(senha, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verificarSenha(senha, armazenado) {
  if (!armazenado) return false
  const [salt, hash] = armazenado.split(':')
  const calculado = scryptSync(senha, salt, 64)
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'))
}

export function gerarToken() {
  return randomBytes(32).toString('hex')
}
