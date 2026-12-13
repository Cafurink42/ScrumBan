// Valores aceitos pela API e seus nomes "bonitos" (usados no histórico)

export const STATUS_LABELS = {
  backlog: 'Backlog',
  sprint: 'Sprint',
  em_andamento: 'Em andamento',
  testes: 'Testes',
  concluido: 'Concluídos',
}

export const PRIORIDADE_LABELS = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
}

// Esforço estimado (pontos). null = ainda não estimado
export const ESFORCOS = [1, 2, 4, 6, 8]

export const STATUS = Object.keys(STATUS_LABELS)
export const PRIORIDADES = Object.keys(PRIORIDADE_LABELS)
