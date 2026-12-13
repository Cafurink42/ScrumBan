import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import EsforcoBadge from '@/components/EsforcoBadge'
import PriorityBadge from '@/components/PriorityBadge'
import UserAvatar from '@/components/UserAvatar'
import { Carregando } from '@/components/Feedback'
import { somarEsforco } from '@/lib/esforco'

// Lista de tarefas do Backlog para escolher quais entram na sprint.
// Componente CONTROLADO: quem guarda a seleção é a página.
//
// Props:
//  - tarefas: lista de tarefas (mesmo formato de GET /api/tarefas)
//  - selecionadas: array com os ids marcados
//  - onChange(ids): chamado com o novo array de ids a cada clique
//  - carregando: mostra "Carregando..." enquanto as tarefas não chegam da API
//  - desabilitado: trava os checkboxes (ex.: enquanto o formulário é enviado)
export default function BacklogPicker({
  tarefas = [],
  selecionadas = [],
  onChange,
  carregando = false,
  desabilitado = false,
}) {
  const todasMarcadas = tarefas.length > 0 && selecionadas.length === tarefas.length
  // O Checkbox do shadcn aceita "indeterminate" (o tracinho) para seleção parcial
  const estadoTodas = todasMarcadas ? true : selecionadas.length > 0 ? 'indeterminate' : false

  // Nunca alteramos o array recebido: sempre criamos um novo (imutabilidade)
  function alternar(id, marcado) {
    onChange(marcado ? [...selecionadas, id] : selecionadas.filter((s) => s !== id))
  }

  function alternarTodas() {
    onChange(todasMarcadas ? [] : tarefas.map((t) => t.id))
  }

  if (carregando) return <Carregando texto="Carregando Backlog..." />

  if (tarefas.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        Nenhuma tarefa no Backlog.
      </p>
    )
  }

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between border-b pb-2">
        <div className="flex items-center gap-2">
          <Checkbox
            id="selecionar-todas"
            checked={estadoTodas}
            onCheckedChange={alternarTodas}
            disabled={desabilitado}
          />
          <Label htmlFor="selecionar-todas">Selecionar todas</Label>
        </div>
        <span className="text-xs text-muted-foreground">
          {tarefas.length} no Backlog · {somarEsforco(tarefas)} pts
        </span>
      </div>

      <ul className="grid gap-1">
        {tarefas.map((tarefa) => (
          <li key={tarefa.id}>
            <Label
              htmlFor={`tarefa-${tarefa.id}`}
              className="flex cursor-pointer items-center gap-3 rounded-lg p-2 font-normal hover:bg-muted/60"
            >
              <Checkbox
                id={`tarefa-${tarefa.id}`}
                checked={selecionadas.includes(tarefa.id)}
                // onCheckedChange recebe true/false (ou "indeterminate")
                onCheckedChange={(marcado) => alternar(tarefa.id, marcado === true)}
                disabled={desabilitado}
              />
              <span className="flex-1">
                <span className="block text-sm">{tarefa.titulo}</span>
                {tarefa.descricao && (
                  <span className="line-clamp-1 text-xs text-muted-foreground">
                    {tarefa.descricao}
                  </span>
                )}
              </span>
              <EsforcoBadge esforco={tarefa.esforco} className="w-12" />
              <PriorityBadge prioridade={tarefa.prioridade} />
              <UserAvatar usuario={tarefa.responsavel} />
            </Label>
          </li>
        ))}
      </ul>
    </div>
  )
}
