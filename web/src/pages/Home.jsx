import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CalendarRange, Gauge, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import KanbanBoard from '@/components/KanbanBoard'
import { Carregando, MensagemErro } from '@/components/Feedback'
import { useSprints } from '@/hooks/useSprints'
import { useUsuarios } from '@/hooks/useUsuarios'
import { api } from '@/lib/api'
import { SITUACOES_SPRINT } from '@/lib/constants'
import { contarSemEstimativa, somarEsforco } from '@/lib/esforco'
import { diasAte, formatarDia } from '@/lib/format'

const TODOS = 'todos'

// Home: quadro Kanban.
// Os filtros ficam na URL (?sprint=2&responsavel=3&busca=login), então dá para
// recarregar a página ou compartilhar o link sem perder o filtro.
// Sem ?sprint na URL, o quadro abre na sprint ATIVA.
export default function Home() {
  const { usuarios } = useUsuarios()
  const { sprints, sprintAtiva, carregando: carregandoSprints } = useSprints()
  const [searchParams, setSearchParams] = useSearchParams()

  const responsavelId = searchParams.get('responsavel') ?? ''
  const busca = searchParams.get('busca') ?? ''
  const sprintSelecionada =
    searchParams.get('sprint') ?? (sprintAtiva ? String(sprintAtiva.id) : TODOS)
  const sprintId = sprintSelecionada === TODOS ? '' : sprintSelecionada
  const sprint = sprints.find((s) => String(s.id) === sprintId) ?? null

  const [tarefas, setTarefas] = useState([])
  const [erro, setErro] = useState(null)
  const [carregadoPara, setCarregadoPara] = useState(null) // filtros da última resposta

  // "Carregando" é derivado: ainda não chegou a resposta para os filtros atuais
  const chaveFiltros = `${sprintId}|${responsavelId}`
  const carregando = carregandoSprints || carregadoPara !== chaveFiltros

  // Sprint e responsável são filtrados pela API.
  // Com uma sprint escolhida, a API devolve só as tarefas dela + o Backlog completo.
  useEffect(() => {
    if (carregandoSprints) return // espera saber qual é a sprint ativa
    let ignorar = false

    api.tarefas
      .listar({ sprint_id: sprintId, responsavel_id: responsavelId })
      .then((dados) => {
        if (ignorar) return
        setTarefas(dados)
        setErro(null)
      })
      .catch((e) => !ignorar && setErro(e.message))
      .finally(() => !ignorar && setCarregadoPara(chaveFiltros))

    return () => {
      ignorar = true
    }
  }, [carregandoSprints, sprintId, responsavelId, chaveFiltros])

  function alterarFiltro(chave, valor) {
    setSearchParams(
      (params) => {
        if (valor) params.set(chave, valor)
        else params.delete(chave)
        return params
      },
      { replace: true }
    )
  }

  // Atualização "otimista": move o card na tela na hora e desfaz se a API falhar.
  // Ao sair do Backlog com uma sprint selecionada, a tarefa entra nessa sprint.
  async function moverTarefa(id, status) {
    const anteriores = tarefas
    setTarefas((atuais) =>
      atuais.map((t) =>
        t.id === id
          ? { ...t, status, sprint: status === 'backlog' ? null : (sprint ?? t.sprint) }
          : t
      )
    )
    try {
      const atualizada = await api.tarefas.mudarStatus(id, status, sprint?.id)
      setTarefas((atuais) => atuais.map((t) => (t.id === id ? { ...t, ...atualizada } : t)))
    } catch (e) {
      setTarefas(anteriores)
      setErro(`Não foi possível mover a tarefa: ${e.message}`)
    }
  }

  // A busca por texto é feita aqui no front, sem ir na API
  const termo = busca.trim().toLowerCase()
  const tarefasFiltradas = termo
    ? tarefas.filter(
        (t) =>
          t.titulo.toLowerCase().includes(termo) ||
          t.descricao?.toLowerCase().includes(termo)
      )
    : tarefas

  return (
    // h-full + flex-col: o quadro ocupa toda a altura que sobra abaixo dos filtros
    <main className="flex h-full flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={sprintSelecionada}
          onValueChange={(v) => alterarFiltro('sprint', v)}
          disabled={carregandoSprints}
        >
          <SelectTrigger className="w-full sm:w-60" aria-label="Sprint">
            <span className="flex items-center gap-2">
              <CalendarRange className="size-4 text-muted-foreground" />
              <SelectValue placeholder="Carregando sprints..." />
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas as tarefas</SelectItem>
            {sprints.map((s) => (
              <SelectItem key={s.id} value={String(s.id)}>
                {s.nome} · {SITUACOES_SPRINT[s.situacao]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar tarefas..."
            className="pl-8"
            value={busca}
            onChange={(e) => alterarFiltro('busca', e.target.value)}
            aria-label="Buscar tarefas"
          />
        </div>

        <Select
          value={responsavelId || TODOS}
          onValueChange={(v) => alterarFiltro('responsavel', v === TODOS ? '' : v)}
        >
          <SelectTrigger className="w-full sm:w-52" aria-label="Filtrar por responsável">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos os responsáveis</SelectItem>
            {usuarios.map((u) => (
              <SelectItem key={u.id} value={String(u.id)}>
                {u.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="text-sm text-muted-foreground">
          {tarefasFiltradas.length} tarefa(s)
        </span>
      </div>

      {sprint && (
        <ResumoSprint
          sprint={sprint}
          // Tarefas da sprint que estão no quadro: o resumo é recalculado a cada mudança
          tarefas={tarefas.filter((t) => t.sprint?.id === sprint.id)}
          filtrado={!!responsavelId}
        />
      )}

      <MensagemErro>{erro}</MensagemErro>

      {carregando && tarefas.length === 0 ? (
        <Carregando texto="Carregando tarefas..." />
      ) : (
        <KanbanBoard
          tarefas={tarefasFiltradas}
          onMove={moverTarefa}
          sprintId={sprint?.id}
          mostrarSprint={!sprint}
        />
      )}
    </main>
  )
}

// Resumo da sprint selecionada. Esforço e progresso são DERIVADOS das tarefas
// do quadro, então mudam na hora quando um card é movido.
function ResumoSprint({ sprint, tarefas, filtrado }) {
  const concluidas = tarefas.filter((t) => t.status === 'concluido')
  const esforcoTotal = somarEsforco(tarefas)
  const esforcoConcluido = somarEsforco(concluidas)
  const semEstimativa = contarSemEstimativa(tarefas)
  const progresso = esforcoTotal ? Math.round((esforcoConcluido / esforcoTotal) * 100) : 0

  const dias = diasAte(sprint.data_fim)
  const prazo =
    sprint.situacao === 'encerrada'
      ? 'encerrada'
      : sprint.situacao === 'planejada'
        ? `começa em ${diasAte(sprint.data_inicio)} dia(s)`
        : dias === 0
          ? 'termina hoje'
          : `faltam ${dias} dia(s)`

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-muted/30 px-4 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium">{sprint.nome}</span>
        <Badge variant={sprint.situacao === 'ativa' ? 'default' : 'secondary'}>
          {SITUACOES_SPRINT[sprint.situacao]}
        </Badge>
        <span className="text-muted-foreground">
          {formatarDia(sprint.data_inicio)} → {formatarDia(sprint.data_fim)} · {prazo}
        </span>
        {sprint.objetivo && <span className="text-muted-foreground">· {sprint.objetivo}</span>}
      </div>

      <div className="flex items-center gap-3 sm:ml-auto" title="Esforço concluído / esforço total">
        <span className="flex items-center gap-1.5 tabular-nums">
          <Gauge className="size-4 text-muted-foreground" />
          <strong>{esforcoConcluido}</strong>
          <span className="text-muted-foreground">/ {esforcoTotal} pts</span>
        </span>
        <div
          className="h-2 w-28 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Progresso da sprint"
          aria-valuenow={progresso}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progresso}%` }} />
        </div>
        <span className="w-9 text-right text-muted-foreground tabular-nums">{progresso}%</span>
        <span className="text-muted-foreground">
          · {concluidas.length}/{tarefas.length} tarefas
          {semEstimativa > 0 && ` · ${semEstimativa} sem estimativa`}
          {filtrado && ' (filtrado)'}
        </span>
      </div>
    </div>
  )
}
