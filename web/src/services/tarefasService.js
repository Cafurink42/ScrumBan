// Service de tarefas usado pela tela "Tarefas" (CRUD).
//
// Um "service" concentra as chamadas HTTP de um recurso. A página não precisa
// saber qual URL ou método HTTP usar: só chama listarTarefas(), criarTarefa()...
//
// A função `request` (lib/api.js) já cuida de:
//  - enviar o token de login no header Authorization
//  - converter `body` para JSON
//  - lançar um Error com a mensagem da API quando a resposta não é 2xx
//    (ex.: 400 → "Título é obrigatório")
//
// Endpoints da API (já prontos no backend, NÃO precisam ser alterados):
//   GET    /api/tarefas        → lista de tarefas
//   POST   /api/tarefas        → cria  (corpo: dados da tarefa) → 201 + tarefa criada
//   PUT    /api/tarefas/:id    → edita (corpo: dados da tarefa) → 200 + tarefa atualizada
//   DELETE /api/tarefas/:id    → exclui                          → 204 (sem corpo)

import { request } from '@/lib/api'

// PRONTO: exemplo de como usar o `request`.
// GET é o método padrão, então não precisa informar `method`.
export function listarTarefas() {
  return request('/tarefas')
}

// TODO (aluno) — passo 1 do TUTORIAL-CRUD-TAREFAS.md
// POST /tarefas com os dados no corpo. Deve retornar a tarefa criada.
// eslint-disable-next-line no-unused-vars
export function criarTarefa(dados) {
  throw new Error('criarTarefa ainda não foi implementado')
}

// TODO (aluno) — passo 1 do TUTORIAL-CRUD-TAREFAS.md
// PUT /tarefas/:id com os dados no corpo. Deve retornar a tarefa atualizada.
// eslint-disable-next-line no-unused-vars
export function atualizarTarefa(id, dados) {
  throw new Error('atualizarTarefa ainda não foi implementado')
}

// TODO (aluno) — passo 1 do TUTORIAL-CRUD-TAREFAS.md
// DELETE /tarefas/:id. A API responde 204 (sem corpo).
// eslint-disable-next-line no-unused-vars
export function excluirTarefa(id) {
  throw new Error('excluirTarefa ainda não foi implementado')
}
