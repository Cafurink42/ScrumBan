// Cálculos de esforço (pontos) — usados no quadro e na tela de sprint.
// São valores DERIVADOS: calcule a partir da lista de tarefas, sem guardar em estado.

export function somarEsforco(tarefas) {
  return tarefas.reduce((total, tarefa) => total + (tarefa.esforco ?? 0), 0)
}

export function contarSemEstimativa(tarefas) {
  return tarefas.filter((tarefa) => !tarefa.esforco).length
}
