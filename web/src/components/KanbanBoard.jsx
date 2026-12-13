import KanbanColumn from '@/components/KanbanColumn'
import { COLUNAS } from '@/lib/constants'

// Ocupa todo o espaço que sobrar na tela; cada coluna rola sozinha.
// Em telas estreitas, o quadro rola na horizontal.
//  - sprintId: sprint selecionada (usada no botão "+" de cada coluna)
//  - mostrarSprint: exibe o nome da sprint em cada card (visão "Todas as tarefas")
export default function KanbanBoard({ tarefas, onMove, sprintId, mostrarSprint }) {
  return (
    <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto">
      {COLUNAS.map((coluna) => (
        <KanbanColumn
          key={coluna.id}
          coluna={coluna}
          tarefas={tarefas.filter((t) => t.status === coluna.id)}
          onMove={onMove}
          sprintId={sprintId}
          mostrarSprint={mostrarSprint}
        />
      ))}
    </div>
  )
}
