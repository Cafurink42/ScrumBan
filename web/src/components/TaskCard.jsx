import { Link } from 'react-router'
import { Flag, MessageSquare, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import EsforcoBadge from '@/components/EsforcoBadge'
import PriorityBadge from '@/components/PriorityBadge'
import TaskHistory from '@/components/TaskHistory'
import UserAvatar from '@/components/UserAvatar'
import { COLUNAS } from '@/lib/constants'

export default function TaskCard({ tarefa, onMove, mostrarSprint = false }) {
  // Arrastar e soltar nativo do HTML: guardamos o id da tarefa no "dataTransfer"
  function handleDragStart(evento) {
    evento.dataTransfer.setData('text/plain', String(tarefa.id))
    evento.dataTransfer.effectAllowed = 'move'
  }

  return (
    <Card
      size="sm"
      draggable
      onDragStart={handleDragStart}
      // shrink-0: dentro da coluna com scroll, o card não pode ser "espremido"
      className="relative shrink-0 cursor-grab gap-2 transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <CardHeader>
        <CardTitle className="pr-12 text-sm">
          {/* "Stretched link": o ::after cobre o card inteiro, tornando tudo clicável */}
          <Link
            to={`/tarefas/${tarefa.id}`}
            draggable={false} // quem é arrastado é o card, não o link
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
          >
            {tarefa.titulo}
          </Link>
        </CardTitle>
      </CardHeader>

      {/* Botões ficam acima do link (z-10) para receber os cliques */}
      <div className="absolute top-2 right-2 z-10 flex">
        <TaskHistory tarefa={tarefa} compacto />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-xs" aria-label="Ações da tarefa">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to={`/tarefas/${tarefa.id}/editar`}>Editar</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Mover para</DropdownMenuLabel>
            {COLUNAS.filter((c) => c.id !== tarefa.status).map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => onMove(tarefa.id, c.id)}>
                {c.titulo}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {(tarefa.descricao || (mostrarSprint && tarefa.sprint)) && (
        <CardContent className="grid gap-1.5">
          {tarefa.descricao && (
            <p className="line-clamp-2 text-xs text-muted-foreground">{tarefa.descricao}</p>
          )}
          {mostrarSprint && tarefa.sprint && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Flag className="size-3" /> {tarefa.sprint.nome}
            </p>
          )}
        </CardContent>
      )}

      <CardFooter className="justify-between">
        <PriorityBadge prioridade={tarefa.prioridade} />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <EsforcoBadge esforco={tarefa.esforco} />
          <span className="flex items-center gap-1" title="Comentários">
            <MessageSquare className="size-3.5" />
            {tarefa.total_comentarios}
          </span>
          <UserAvatar usuario={tarefa.responsavel} />
        </div>
      </CardFooter>
    </Card>
  )
}
