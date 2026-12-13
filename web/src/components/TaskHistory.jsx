import { useState } from 'react'
import {
  ArrowRightLeft,
  Flag,
  History,
  MessageSquarePlus,
  MessageSquareX,
  Pencil,
  Plus,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Carregando, MensagemErro } from '@/components/Feedback'
import { api } from '@/lib/api'
import { formatarData } from '@/lib/format'

const ICONES = {
  criada: Plus,
  editada: Pencil,
  status: ArrowRightLeft,
  comentario_adicionado: MessageSquarePlus,
  comentario_removido: MessageSquareX,
  sprint: Flag,
}

/**
 * Botão que abre o histórico (log) de uma tarefa num painel lateral.
 * O histórico é buscado na API sempre que o painel abre, então está sempre atualizado.
 *
 * Props:
 *  - tarefa: { id, titulo }
 *  - compacto: true mostra só o ícone (usado no card)
 */
export default function TaskHistory({ tarefa, compacto = false }) {
  const [eventos, setEventos] = useState(null)
  const [erro, setErro] = useState(null)

  // Busca no evento de abrir (não precisa de useEffect)
  function handleOpenChange(aberto) {
    if (!aberto) return
    setEventos(null)
    setErro(null)
    api.tarefas.historico(tarefa.id).then(setEventos).catch((e) => setErro(e.message))
  }

  return (
    <Sheet onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        {compacto ? (
          <Button variant="ghost" size="icon-xs" aria-label="Histórico da tarefa" title="Histórico">
            <History />
          </Button>
        ) : (
          <Button variant="outline">
            <History /> Histórico
          </Button>
        )}
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>Histórico</SheetTitle>
          <SheetDescription>
            #{tarefa.id} · {tarefa.titulo}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          <MensagemErro>{erro}</MensagemErro>
          {!eventos && !erro && <Carregando />}

          {eventos && (
            <ol className="relative grid gap-5 border-l pl-6">
              {eventos.map((evento) => {
                const Icone = ICONES[evento.tipo] ?? History
                return (
                  <li key={evento.id} className="relative">
                    <span className="absolute top-0 -left-[37px] grid size-6 place-items-center rounded-full border bg-background">
                      <Icone className="size-3.5 text-muted-foreground" />
                    </span>
                    <p className="text-sm">{evento.descricao}</p>
                    <p className="text-xs text-muted-foreground">
                      {evento.usuario.nome} · {formatarData(evento.criado_em)}
                    </p>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
