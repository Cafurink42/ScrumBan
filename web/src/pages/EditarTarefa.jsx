import { useNavigate, useParams } from 'react-router'
import { Card, CardContent } from '@/components/ui/card'
import { Carregando, MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import TaskForm from '@/components/TaskForm'
import { useTarefa } from '@/hooks/useTarefa'
import { api } from '@/lib/api'
import NaoEncontrado from '@/pages/NaoEncontrado'

export default function EditarTarefa() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { tarefa, carregando, erro } = useTarefa(id)

  async function salvar(dados) {
    await api.tarefas.atualizar(id, dados)
    navigate(`/tarefas/${id}`)
  }

  if (carregando) return <Carregando />
  if (erro?.status === 404) return <NaoEncontrado />
  if (erro) {
    return (
      <PageContainer titulo="Editar tarefa">
        <MensagemErro>{erro.message}</MensagemErro>
      </PageContainer>
    )
  }

  // Converte o formato da API para o formato dos campos do formulário
  const valoresIniciais = {
    titulo: tarefa.titulo,
    descricao: tarefa.descricao ?? '',
    prioridade: tarefa.prioridade,
    esforco: tarefa.esforco ? String(tarefa.esforco) : '',
    status: tarefa.status,
    responsavel_id: tarefa.responsavel ? String(tarefa.responsavel.id) : '',
    sprint_id: tarefa.sprint ? String(tarefa.sprint.id) : '',
  }

  return (
    <PageContainer
      titulo="Editar tarefa"
      descricao={`#${tarefa.id} · ${tarefa.titulo}`}
      voltarPara={`/tarefas/${id}`}
    >
      <Card>
        <CardContent>
          <TaskForm
            key={tarefa.id}
            valoresIniciais={valoresIniciais}
            onSubmit={salvar}
            onCancel={() => navigate(`/tarefas/${id}`)}
            textoBotao="Salvar alterações"
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
