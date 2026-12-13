import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import PriorityBadge from '@/components/PriorityBadge'
import { PRIORIDADES } from '@/lib/constants'
import { contarSemEstimativa, somarEsforco } from '@/lib/esforco'
import { formatarDia } from '@/lib/format'

// Resumo da sprint que está sendo montada.
//
// Props:
//  - valores: valores do formulário ({ nome, objetivo, data_inicio, data_fim })
//  - tarefasSelecionadas: tarefas (objetos) marcadas no <BacklogPicker>
//
// Tudo aqui é valor DERIVADO: calculado durante a renderização, sem useState.
export default function SprintResumo({ valores = {}, tarefasSelecionadas = [] }) {
  const { data_inicio, data_fim } = valores

  const esforco = somarEsforco(tarefasSelecionadas)
  const semEstimativa = contarSemEstimativa(tarefasSelecionadas)
  const duracao = calcularDuracao(data_inicio, data_fim)
  const porPrioridade = contarPorPrioridade(tarefasSelecionadas)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumo</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 text-sm">
        <Linha rotulo="Período">
          {formatarDia(data_inicio) || '—'} → {formatarDia(data_fim) || '—'}
        </Linha>
        <Linha rotulo="Duração">
          {duracao === null ? '—' : duracao} {duracao === 1 ? 'dia' : 'dias'}
        </Linha>
        <Linha rotulo="Tarefas selecionadas">{tarefasSelecionadas.length}</Linha>
        <Linha rotulo="Esforço da sprint">{esforco} pts</Linha>
        {semEstimativa > 0 && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {semEstimativa} tarefa(s) sem estimativa de esforço não entram na soma.
          </p>
        )}

        <Separator />

        <div className="grid gap-2">
          <span className="text-xs text-muted-foreground">Por prioridade</span>
          {PRIORIDADES.map((p) => (
            <div key={p.id} className="flex items-center justify-between">
              <PriorityBadge prioridade={p.id} />
              <span className="tabular-nums">{porPrioridade[p.id] ?? 0}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// Duração em dias, contando início e fim (data_fim - data_inicio + 1).
// Retorna null se faltar alguma data ou se o fim for antes do início.
// Usa Date.UTC para não sofrer com fuso/horário de verão.
function calcularDuracao(inicio, fim) {
  if (!inicio || !fim) return null
  const paraUTC = (texto) => {
    const [ano, mes, dia] = texto.split('-').map(Number)
    return Date.UTC(ano, mes - 1, dia)
  }
  const dias = Math.round((paraUTC(fim) - paraUTC(inicio)) / 86_400_000) + 1
  return dias > 0 ? dias : null
}

// { baixa: 1, alta: 2, ... }
function contarPorPrioridade(tarefas) {
  return tarefas.reduce((contagem, tarefa) => {
    contagem[tarefa.prioridade] = (contagem[tarefa.prioridade] ?? 0) + 1
    return contagem
  }, {})
}

function Linha({ rotulo, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted-foreground">{rotulo}</span>
      <span className="font-medium tabular-nums">{children}</span>
    </div>
  )
}
