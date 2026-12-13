import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import BacklogPicker from '@/components/sprint/BacklogPicker'
import SprintFields from '@/components/sprint/SprintFields'
import SprintResumo from '@/components/sprint/SprintResumo'
import { api } from '@/lib/api'

// Tela "Nova sprint":
//  1. Estado do formulário (campos controlados em <SprintFields>)
//  2. Busca as tarefas do Backlog na API
//  3. Valida no front (nome e datas obrigatórios; fim >= início)
//  4. Envia para POST /api/sprints e mostra os erros da API (ex.: 409 período em conflito)
//  5. Depois de criar, abre o quadro já na sprint nova
//
// Obs.: o esforço da sprint NÃO é enviado — a API soma o esforço das tarefas.

const VALORES_INICIAIS = { nome: '', objetivo: '', data_inicio: '', data_fim: '' }

function validar({ nome, data_inicio, data_fim }) {
  const erros = {}
  if (!nome.trim()) erros.nome = 'Informe o nome da sprint.'
  if (!data_inicio) erros.data_inicio = 'Informe a data de início.'
  if (!data_fim) erros.data_fim = 'Informe a data de fim.'
  // Strings "AAAA-MM-DD" podem ser comparadas direto (ordem alfabética = ordem cronológica)
  else if (data_inicio && data_fim < data_inicio) {
    erros.data_fim = 'A data de fim deve ser igual ou posterior à de início.'
  }
  return erros
}

export default function NovaSprint() {
  const navigate = useNavigate()

  // ---------- Formulário ----------
  const [valores, setValores] = useState(VALORES_INICIAIS)
  const [erros, setErros] = useState({})
  const [erroApi, setErroApi] = useState(null)
  const [enviando, setEnviando] = useState(false)

  // ---------- Backlog ----------
  const [tarefasBacklog, setTarefasBacklog] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erroBacklog, setErroBacklog] = useState(null)

  // Ids das tarefas marcadas no <BacklogPicker>
  const [idsSelecionados, setIdsSelecionados] = useState([])

  useEffect(() => {
    let cancelado = false // evita setState se a tela for desmontada antes da resposta

    api.tarefas
      .listar({ status: 'backlog' })
      .then((tarefas) => !cancelado && setTarefasBacklog(tarefas))
      .catch((err) => !cancelado && setErroBacklog(err.message))
      .finally(() => !cancelado && setCarregando(false))

    return () => {
      cancelado = true
    }
  }, [])

  // Valor DERIVADO (sem useState): os objetos das tarefas marcadas.
  const tarefasSelecionadas = tarefasBacklog.filter((t) => idsSelecionados.includes(t.id))

  function alterarCampo(campo, valor) {
    setValores((anteriores) => ({ ...anteriores, [campo]: valor }))
    // Some com o erro do campo assim que o usuário corrige
    if (erros[campo]) setErros((anteriores) => ({ ...anteriores, [campo]: undefined }))
  }

  async function handleSubmit(evento) {
    evento.preventDefault()
    setErroApi(null)

    const novosErros = validar(valores)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) {
      // Leva o foco para o primeiro campo com erro
      document.getElementById(Object.keys(novosErros)[0])?.focus()
      return
    }

    setEnviando(true)
    try {
      const sprint = await api.sprints.criar({
        nome: valores.nome.trim(),
        objetivo: valores.objetivo.trim() || null,
        data_inicio: valores.data_inicio,
        data_fim: valores.data_fim,
        tarefa_ids: idsSelecionados,
      })
      navigate(`/?sprint=${sprint.id}`)
    } catch (err) {
      setErroApi(err.message)
      setEnviando(false)
    }
  }

  return (
    <PageContainer
      className="max-w-6xl"
      titulo="Nova sprint"
      descricao="Defina o período da sprint e escolha as tarefas do Backlog que farão parte dela."
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="grid items-start gap-6 lg:grid-cols-[1fr_300px]"
      >
        <div className="grid gap-6">
          <MensagemErro titulo="Não foi possível criar a sprint">{erroApi}</MensagemErro>

          <Card>
            <CardHeader>
              <CardTitle>Dados da sprint</CardTitle>
              <CardDescription>Uma sprint não pode ter dias em comum com outra.</CardDescription>
            </CardHeader>
            <CardContent>
              <SprintFields
                valores={valores}
                erros={erros}
                onChange={alterarCampo}
                desabilitado={enviando}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tarefas do Backlog</CardTitle>
              <CardDescription>
                As tarefas escolhidas saem do Backlog e vão para a coluna Sprint.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <MensagemErro titulo="Não foi possível carregar o Backlog">{erroBacklog}</MensagemErro>
              {!erroBacklog && (
                <BacklogPicker
                  tarefas={tarefasBacklog}
                  selecionadas={idsSelecionados}
                  onChange={setIdsSelecionados}
                  carregando={carregando}
                  desabilitado={enviando}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-0">
          {/* O resumo é recalculado a cada mudança no formulário ou na seleção */}
          <SprintResumo valores={valores} tarefasSelecionadas={tarefasSelecionadas} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => navigate(-1)} disabled={enviando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? 'Criando...' : 'Criar sprint'}
            </Button>
          </div>
        </aside>
      </form>
    </PageContainer>
  )
}
