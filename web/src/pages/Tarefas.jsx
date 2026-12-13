import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import EsforcoBadge from '@/components/EsforcoBadge'
import { Carregando, MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import PriorityBadge from '@/components/PriorityBadge'
import UserAvatar from '@/components/UserAvatar'
// TODO (aluno) — passos 2 a 5: descomentar os imports abaixo quando for usar
// import ConfirmarExclusao from '@/components/tarefas/ConfirmarExclusao'
// import TarefaDialog from '@/components/tarefas/TarefaDialog'
import { tituloColuna } from '@/lib/constants'
import { listarTarefas } from '@/services/tarefasService'

// =====================================================================
// Tela "Tarefas" — CRUD em tabela.
//
//   PRONTO: listar (Read) — busca as tarefas na API e mostra na tabela.
//   PRONTO: buscar — filtra a tabela pelo texto digitado (no front, sem chamar a API).
//   ALUNO:  criar (Create), editar (Update) e excluir (Delete).
//
// Siga o arquivo TUTORIAL-CRUD-TAREFAS.md, na raiz do projeto.
// =====================================================================

export default function Tarefas() {
  // ---------- LISTAR (pronto) ----------
  const [tarefas, setTarefas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let ignorar = false // evita setState se a tela for fechada antes da resposta

    listarTarefas()
      .then((dados) => !ignorar && setTarefas(dados))
      .catch((e) => !ignorar && setErro(e.message))
      .finally(() => !ignorar && setCarregando(false))

    return () => {
      ignorar = true
    }
  }, [])

  // ---------- BUSCAR (pronto) ----------
  const [busca, setBusca] = useState('')

  // Valor DERIVADO (sem useState): recalculado a cada renderização a partir de
  // `tarefas` + `busca`. Assim, criar/editar/excluir já reflete na busca sozinho.
  const tarefasFiltradas = filtrarTarefas(tarefas, busca)

  // ---------- ESTADO DOS MODAIS ----------
  // TODO (aluno) — passo 2: criar os estados que controlam os modais

  // ---------- CRIAR / EDITAR ----------
  // TODO (aluno) — passo 3: abrir o modal vazio para criar
  function abrirNovaTarefa() {}

  // TODO (aluno) — passo 4: abrir o modal preenchido para editar
  // eslint-disable-next-line no-unused-vars
  function abrirEdicao(tarefa) {}

  // TODO (aluno) — passos 3 e 4: salvar (criar OU atualizar) e atualizar a tabela
  // async function salvarTarefa(dados) {}

  // ---------- EXCLUIR ----------
  // TODO (aluno) — passo 5: abrir a confirmação de exclusão
  // eslint-disable-next-line no-unused-vars
  function pedirExclusao(tarefa) {}

  // TODO (aluno) — passo 5: excluir na API e tirar da tabela
  // async function confirmarExclusao() {}

  return (
    <PageContainer
      className="max-w-6xl"
      titulo="Tarefas"
      descricao="Todas as tarefas do projeto, em formato de tabela."
      acoes={
        <Button onClick={abrirNovaTarefa}>
          <Plus /> Nova tarefa
        </Button>
      }
    >
      <MensagemErro titulo="Não foi possível carregar as tarefas">{erro}</MensagemErro>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por título, descrição, responsável ou #id"
            aria-label="Buscar tarefa"
            className="px-8 [&::-webkit-search-cancel-button]:hidden"
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
              aria-label="Limpar busca"
              title="Limpar busca"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        {!carregando && (
          <span className="text-sm text-muted-foreground">
            {busca
              ? `${tarefasFiltradas.length} de ${tarefas.length} tarefa(s)`
              : `${tarefas.length} tarefa(s)`}
          </span>
        )}
      </div>

      <Card className="py-0">
        <CardContent className="px-0">
          {carregando ? (
            <Carregando texto="Carregando tarefas..." />
          ) : tarefas.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nenhuma tarefa cadastrada.
            </p>
          ) : tarefasFiltradas.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Nenhuma tarefa encontrada para “{busca}”.
            </p>
          ) : (
            <TabelaTarefas
              tarefas={tarefasFiltradas}
              onEditar={abrirEdicao}
              onExcluir={pedirExclusao}
            />
          )}
        </CardContent>
      </Card>

      {/* TODO (aluno) — passos 3 e 4: modal de criar/editar
      <TarefaDialog
        aberto={...}
        onOpenChange={...}
        tarefa={...}
        onSalvar={salvarTarefa}
      />
      */}

      {/* TODO (aluno) — passo 5: modal de confirmação de exclusão
      <ConfirmarExclusao
        tarefa={...}
        onCancelar={...}
        onConfirmar={confirmarExclusao}
      />
      */}
    </PageContainer>
  )
}

// ---------- Busca (pronta) ----------

// "Ação" → "acao": ignora maiúsculas e acentos ao comparar
function normalizar(texto) {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

// Procura o texto no título, na descrição e no nome do responsável.
// "#12" ou "12" também encontram a tarefa de id 12.
function filtrarTarefas(tarefas, busca) {
  const termo = normalizar(busca.trim())
  if (!termo) return tarefas

  return tarefas.filter((tarefa) => {
    if (String(tarefa.id) === termo.replace(/^#/, '')) return true
    return [tarefa.titulo, tarefa.descricao, tarefa.responsavel?.nome].some((campo) =>
      normalizar(campo).includes(termo)
    )
  })
}

// ---------- Tabela (pronta) ----------
// Só mostra dados e avisa a página quando um botão é clicado (onEditar / onExcluir).
function TabelaTarefas({ tarefas, onEditar, onExcluir }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">#</th>
            <th className="px-4 py-3 font-medium">Título</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Prioridade</th>
            <th className="px-4 py-3 font-medium">Esforço</th>
            <th className="px-4 py-3 font-medium">Responsável</th>
            <th className="px-4 py-3 font-medium">Sprint</th>
            <th className="px-4 py-3 text-right font-medium">Ações</th>
          </tr>
        </thead>
        <tbody>
          {tarefas.map((tarefa) => (
            <tr key={tarefa.id} className="border-b last:border-0 hover:bg-muted/30">
              <td className="px-4 py-3 text-muted-foreground tabular-nums">{tarefa.id}</td>
              <td className="max-w-xs px-4 py-3">
                <Link to={`/tarefas/${tarefa.id}`} className="font-medium hover:underline">
                  {tarefa.titulo}
                </Link>
              </td>
              <td className="px-4 py-3">
                <Badge variant="outline">{tituloColuna(tarefa.status)}</Badge>
              </td>
              <td className="px-4 py-3">
                <PriorityBadge prioridade={tarefa.prioridade} />
              </td>
              <td className="px-4 py-3">
                <EsforcoBadge esforco={tarefa.esforco} />
              </td>
              <td className="px-4 py-3">
                {tarefa.responsavel ? (
                  <span className="flex items-center gap-2">
                    <UserAvatar usuario={tarefa.responsavel} />
                    {tarefa.responsavel.nome}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-muted-foreground">{tarefa.sprint?.nome ?? '—'}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEditar(tarefa)}
                    aria-label={`Editar tarefa ${tarefa.titulo}`}
                    title="Editar"
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => onExcluir(tarefa)}
                    aria-label={`Excluir tarefa ${tarefa.titulo}`}
                    title="Excluir"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
