import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Pencil, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import CommentForm from '@/components/CommentForm'
import CommentList from '@/components/CommentList'
import { Carregando, MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import EsforcoBadge from '@/components/EsforcoBadge'
import PriorityBadge from '@/components/PriorityBadge'
import TaskHistory from '@/components/TaskHistory'
import UserAvatar from '@/components/UserAvatar'
import { useTarefa } from '@/hooks/useTarefa'
import { api } from '@/lib/api'
import { COLUNAS } from '@/lib/constants'
import { formatarData } from '@/lib/format'
import NaoEncontrado from '@/pages/NaoEncontrado'

function Info({ rotulo, children }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="flex items-center gap-1.5 text-sm">{children}</dd>
    </div>
  )
}

export default function TarefaDetalhes() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { tarefa, setTarefa, carregando, erro } = useTarefa(id)
  const [erroAcao, setErroAcao] = useState(null)

  async function mudarStatus(status) {
    try {
      setTarefa(await api.tarefas.mudarStatus(id, status))
    } catch (e) {
      setErroAcao(e.message)
    }
  }

  async function excluirTarefa() {
    try {
      await api.tarefas.excluir(id)
      navigate('/', { replace: true })
    } catch (e) {
      setErroAcao(e.message)
    }
  }

  // O autor é o usuário logado (a API pega pelo token).
  // Se falhar, o erro sobe para o CommentForm exibir no próprio formulário.
  async function adicionarComentario(texto) {
    const novo = await api.comentarios.criar(id, texto)
    setTarefa((t) => ({ ...t, comentarios: [...t.comentarios, novo] }))
  }

  async function excluirComentario(comentarioId) {
    try {
      await api.comentarios.excluir(comentarioId)
      setTarefa((t) => ({
        ...t,
        comentarios: t.comentarios.filter((c) => c.id !== comentarioId),
      }))
    } catch (e) {
      setErroAcao(e.message)
    }
  }

  if (carregando) return <Carregando />
  if (erro?.status === 404) return <NaoEncontrado />
  if (erro) {
    return (
      <PageContainer titulo="Tarefa">
        <MensagemErro>{erro.message}</MensagemErro>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      titulo={tarefa.titulo}
      descricao={`#${tarefa.id} · criada por ${tarefa.criado_por.nome} em ${formatarData(tarefa.criado_em)} · atualizada em ${formatarData(tarefa.atualizado_em)}`}
      acoes={
        <>
          <TaskHistory tarefa={tarefa} />
          <Button variant="outline" asChild>
            <Link to={`/tarefas/${tarefa.id}/editar`}>
              <Pencil /> Editar
            </Link>
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 /> Excluir
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir tarefa?</AlertDialogTitle>
                <AlertDialogDescription>
                  “{tarefa.titulo}” e seus comentários serão apagados. Essa ação não pode ser
                  desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={excluirTarefa}>
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      }
    >
      <MensagemErro>{erroAcao}</MensagemErro>

      <Card>
        <CardContent className="grid gap-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <Info rotulo="Status">
              <Select value={tarefa.status} onValueChange={mudarStatus}>
                <SelectTrigger size="sm" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COLUNAS.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Info>
            <Info rotulo="Prioridade">
              <PriorityBadge prioridade={tarefa.prioridade} />
            </Info>
            <Info rotulo="Esforço">
              <EsforcoBadge esforco={tarefa.esforco} className="text-sm text-foreground" />
            </Info>
            <Info rotulo="Responsável">
              <UserAvatar usuario={tarefa.responsavel} />
              {tarefa.responsavel?.nome ?? 'Sem responsável'}
            </Info>
            <Info rotulo="Sprint">
              {tarefa.sprint ? (
                <Link to={`/?sprint=${tarefa.sprint.id}`} className="hover:underline">
                  {tarefa.sprint.nome}
                </Link>
              ) : (
                <span className="text-muted-foreground">
                  {tarefa.status === 'backlog' ? 'Backlog' : 'Sem sprint'}
                </span>
              )}
            </Info>
          </dl>

          <div className="grid gap-1">
            <h2 className="text-xs text-muted-foreground">Descrição</h2>
            <p className="text-sm whitespace-pre-wrap">
              {tarefa.descricao || <span className="text-muted-foreground">Sem descrição.</span>}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Comentários ({tarefa.comentarios.length})</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6">
          <CommentList comentarios={tarefa.comentarios} onDelete={excluirComentario} />
          <CommentForm onSubmit={adicionarComentario} />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
