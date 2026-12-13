import { useNavigate, useSearchParams } from 'react-router'
import { Card, CardContent } from '@/components/ui/card'
import PageContainer from '@/components/PageContainer'
import TaskForm from '@/components/TaskForm'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'
import { COLUNAS } from '@/lib/constants'

export default function NovaTarefa() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { usuario } = useAuth()

  // /tarefas/nova?status=sprint já abre com a coluna escolhida
  const statusUrl = searchParams.get('status')
  const statusInicial = COLUNAS.some((c) => c.id === statusUrl) ? statusUrl : 'backlog'
  // ...e ?sprint=2 já seleciona a sprint (Backlog nunca tem sprint)
  const sprintInicial = statusInicial === 'backlog' ? '' : (searchParams.get('sprint') ?? '')

  // O criador é definido pela API a partir do usuário logado (token)
  async function criarTarefa(dados) {
    const tarefa = await api.tarefas.criar(dados)
    navigate(`/tarefas/${tarefa.id}`)
  }

  return (
    <PageContainer titulo="Nova tarefa" descricao={`Será criada por ${usuario.nome}.`}>
      <Card>
        <CardContent>
          <TaskForm
            key={`${statusInicial}-${sprintInicial}`} // recria o form se a URL mudar
            valoresIniciais={{ status: statusInicial, sprint_id: sprintInicial }}
            onSubmit={criarTarefa}
            onCancel={() => navigate(-1)}
            textoBotao="Criar tarefa"
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}
