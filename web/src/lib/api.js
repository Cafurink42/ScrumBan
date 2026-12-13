// Cliente HTTP da API. Todas as chamadas passam pela função `request`,
// que envia o token de login, converte o corpo para JSON e
// transforma respostas de erro em exceções.
//
// `request` também é exportada para ser usada pelos services (ex.: services/tarefasService.js).

import { lerToken, limparToken } from '@/lib/token'

const BASE_URL = '/api' // o proxy do Vite redireciona para o Express

// O AuthProvider registra aqui o que fazer quando a sessão expira (401)
let aoPerderSessao = () => {}
export function definirAoPerderSessao(funcao) {
  aoPerderSessao = funcao
}

export async function request(caminho, { method = 'GET', body } = {}) {
  const token = lerToken()
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  // Arquivo (File/Blob, ex.: foto): vai como está, com o tipo dele (image/png...).
  // Qualquer outra coisa vai como JSON.
  const ehArquivo = body instanceof Blob
  if (ehArquivo) headers['Content-Type'] = body.type
  else if (body) headers['Content-Type'] = 'application/json'

  const resposta = await fetch(BASE_URL + caminho, {
    method,
    headers,
    body: ehArquivo ? body : body ? JSON.stringify(body) : undefined,
  })

  // Token inválido/expirado: desloga (o roteador leva para a tela de login)
  if (resposta.status === 401 && token) {
    limparToken()
    aoPerderSessao()
  }

  if (resposta.status === 204) return null

  const dados = await resposta.json().catch(() => null)

  if (!resposta.ok) {
    // A API responde { erro: '...' } ou { erros: ['...', '...'] }
    const mensagem = dados?.erros?.join('. ') ?? dados?.erro ?? `Erro ${resposta.status}`
    const erro = new Error(mensagem)
    erro.status = resposta.status
    throw erro
  }

  return dados
}

function querystring(filtros = {}) {
  const params = new URLSearchParams()
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') params.set(chave, valor)
  })
  const texto = params.toString()
  return texto ? `?${texto}` : ''
}

export const api = {
  auth: {
    login: (dados) => request('/auth/login', { method: 'POST', body: dados }),
    cadastro: (dados) => request('/auth/cadastro', { method: 'POST', body: dados }),
    eu: () => request('/auth/eu'),
    logout: () => request('/auth/logout', { method: 'POST' }),
  },

  usuarios: {
    listar: () => request('/usuarios'),
    // arquivo: o File escolhido no <input type="file"> (o corpo da requisição é a própria imagem)
    enviarFoto: (arquivo) => request('/usuarios/eu/foto', { method: 'PUT', body: arquivo }),
    removerFoto: () => request('/usuarios/eu/foto', { method: 'DELETE' }),
  },

  tarefas: {
    listar: (filtros) => request(`/tarefas${querystring(filtros)}`),
    buscar: (id) => request(`/tarefas/${id}`),
    historico: (id) => request(`/tarefas/${id}/historico`),
    criar: (dados) => request('/tarefas', { method: 'POST', body: dados }),
    atualizar: (id, dados) => request(`/tarefas/${id}`, { method: 'PUT', body: dados }),
    // sprintId (opcional): sprint em que a tarefa fica ao sair do Backlog
    mudarStatus: (id, status, sprintId) =>
      request(`/tarefas/${id}/status`, {
        method: 'PATCH',
        body: { status, sprint_id: sprintId },
      }),
    excluir: (id) => request(`/tarefas/${id}`, { method: 'DELETE' }),
  },

  sprints: {
    listar: () => request('/sprints'),
    // { nome, objetivo, data_inicio, data_fim, tarefa_ids: [1, 2] }
    criar: (dados) => request('/sprints', { method: 'POST', body: dados }),
  },

  comentarios: {
    criar: (tarefaId, texto) =>
      request(`/tarefas/${tarefaId}/comentarios`, { method: 'POST', body: { texto } }),
    excluir: (id) => request(`/comentarios/${id}`, { method: 'DELETE' }),
  },
}
