// Os ids precisam ser iguais aos aceitos pela API (api/src/db.js)

export const COLUNAS = [
  { id: 'backlog', titulo: 'Backlog' },
  { id: 'sprint', titulo: 'Sprint' },
  { id: 'em_andamento', titulo: 'Em andamento' },
  { id: 'testes', titulo: 'Testes' },
  { id: 'concluido', titulo: 'Concluídos' },
]

export const PRIORIDADES = [
  { id: 'baixa', titulo: 'Baixa' },
  { id: 'media', titulo: 'Média' },
  { id: 'alta', titulo: 'Alta' },
  { id: 'urgente', titulo: 'Urgente' },
]

export function tituloColuna(id) {
  return COLUNAS.find((c) => c.id === id)?.titulo ?? id
}

export function tituloPrioridade(id) {
  return PRIORIDADES.find((p) => p.id === id)?.titulo ?? id
}

export const SITUACOES_SPRINT = {
  planejada: 'Planejada',
  ativa: 'Ativa',
  encerrada: 'Encerrada',
}

// Esforço estimado (pontos). '' / null = não estimado
export const ESFORCOS = [1, 2, 4, 6, 8]
