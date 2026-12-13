import { useState } from 'react'
import { Link } from 'react-router'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import TaskCard from '@/components/TaskCard'
import { somarEsforco } from '@/lib/esforco'
import { cn } from '@/lib/utils'

// "+" da coluna: já abre o formulário com a coluna (e a sprint selecionada, se houver)
function linkNovaTarefa(status, sprintId) {
  const params = new URLSearchParams({ status })
  if (sprintId && status !== 'backlog') params.set('sprint', sprintId)
  return `/tarefas/nova?${params}`
}

export default function KanbanColumn({ coluna, tarefas, onMove, sprintId, mostrarSprint }) {
  const [destacada, setDestacada] = useState(false)

  function handleDragOver(evento) {
    evento.preventDefault() // sem isso o navegador não permite o "drop"
    evento.dataTransfer.dropEffect = 'move'
    setDestacada(true)
  }

  function handleDragLeave(evento) {
    // Ignora quando o mouse só passou para um elemento filho da coluna
    if (!evento.currentTarget.contains(evento.relatedTarget)) setDestacada(false)
  }

  function handleDrop(evento) {
    evento.preventDefault()
    setDestacada(false)
    const id = Number(evento.dataTransfer.getData('text/plain'))
    const tarefa = tarefas.find((t) => t.id === id)
    // Só move se a tarefa veio de OUTRA coluna
    if (id && !tarefa) onMove(id, coluna.id)
  }

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      // min-h-0 permite que a coluna encolha e o scroll aconteça na lista de cards
      className={cn(
        'flex min-h-0 min-w-64 flex-1 flex-col rounded-xl bg-muted/60 ring-2 ring-transparent transition-colors',
        destacada && 'bg-muted ring-primary/30'
      )}
    >
      <header className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
        <h2 className="text-sm font-semibold">{coluna.titulo}</h2>
        <div className="flex items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground tabular-nums" title="Esforço da coluna">
            {somarEsforco(tarefas)} pts
          </span>
          <Badge variant="outline" title="Tarefas">
            {tarefas.length}
          </Badge>
          <Button variant="ghost" size="icon-xs" asChild>
            <Link
              to={linkNovaTarefa(coluna.id, sprintId)}
              aria-label={`Nova tarefa em ${coluna.titulo}`}
            >
              <Plus />
            </Link>
          </Button>
        </div>
      </header>

      {/* Scroll independente em cada coluna */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pt-1 pb-3">
        {tarefas.map((tarefa) => (
          <TaskCard key={tarefa.id} tarefa={tarefa} onMove={onMove} mostrarSprint={mostrarSprint} />
        ))}

        {tarefas.length === 0 && (
          <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
            Arraste uma tarefa para cá
          </p>
        )}
      </div>
    </section>
  )
}
