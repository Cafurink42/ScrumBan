// Guarda o token de login no navegador para sobreviver a um F5.
// try/catch: o localStorage pode estar bloqueado (ex.: algumas abas anônimas).

const CHAVE = 'token'

export function lerToken() {
  try {
    return localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

export function salvarToken(token) {
  try {
    localStorage.setItem(CHAVE, token)
  } catch {
    // ignora
  }
}

export function limparToken() {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    // ignora
  }
}
