import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ErroCampo, MensagemErro } from '@/components/Feedback'
import { useSprints } from '@/hooks/useSprints'
import { useUsuarios } from '@/hooks/useUsuarios'
import { COLUNAS, ESFORCOS, PRIORIDADES, SITUACOES_SPRINT } from '@/lib/constants'
import { formatarDia } from '@/lib/format'

const VALORES_PADRAO = {
  titulo: '',
  descricao: '',
  prioridade: 'media',
  esforco: '', // '' = não estimado
  status: 'backlog',
  responsavel_id: '', // '' = sem responsável
  sprint_id: '', // '' = sem sprint
}

// O Select do Radix não aceita value="" num item, então usamos um valor "sentinela"
const SEM_RESPONSAVEL = 'nenhum'
const SEM_SPRINT = 'nenhuma'
const SEM_ESFORCO = 'nao-estimado'

function validar(valores) {
  const erros = {}
  const titulo = valores.titulo.trim()

  if (!titulo) erros.titulo = 'Informe o título.'
  else if (titulo.length < 3) erros.titulo = 'O título precisa ter pelo menos 3 caracteres.'
  else if (titulo.length > 100) erros.titulo = 'O título pode ter no máximo 100 caracteres.'

  if (valores.descricao.length > 1000) {
    erros.descricao = 'A descrição pode ter no máximo 1000 caracteres.'
  }

  return erros
}

/**
 * Formulário controlado de tarefa — usado para criar e para editar.
 *
 * Props:
 *  - valoresIniciais: preenche os campos (modo edição)
 *  - onSubmit(dados): função assíncrona chamada com os dados já validados
 *  - onCancel: opcional, mostra o botão "Cancelar"
 *  - textoBotao: texto do botão de envio
 */
export default function TaskForm({ valoresIniciais, onSubmit, onCancel, textoBotao = 'Salvar' }) {
  const { usuarios } = useUsuarios()
  const { sprints } = useSprints()

  const [valores, setValores] = useState({ ...VALORES_PADRAO, ...valoresIniciais })
  const [erros, setErros] = useState({})
  const [erroServidor, setErroServidor] = useState(null)
  const [enviando, setEnviando] = useState(false)

  function alterar(campo, valor) {
    setValores((anteriores) => ({ ...anteriores, [campo]: valor }))
    // Some com o erro do campo assim que o usuário corrige
    if (erros[campo]) setErros((anteriores) => ({ ...anteriores, [campo]: undefined }))
  }

  // Regra da API: tarefa no Backlog não pertence a sprint
  function alterarStatus(status) {
    alterar('status', status)
    if (status === 'backlog') alterar('sprint_id', '')
  }

  // Um único handler para inputs nativos, usando o atributo `name`
  function handleChange(evento) {
    alterar(evento.target.name, evento.target.value)
  }

  async function handleSubmit(evento) {
    evento.preventDefault()

    const novosErros = validar(valores)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    setEnviando(true)
    setErroServidor(null)
    try {
      await onSubmit({
        titulo: valores.titulo.trim(),
        descricao: valores.descricao.trim() || null,
        prioridade: valores.prioridade,
        esforco: valores.esforco ? Number(valores.esforco) : null,
        status: valores.status,
        responsavel_id: valores.responsavel_id ? Number(valores.responsavel_id) : null,
        sprint_id: valores.sprint_id ? Number(valores.sprint_id) : null,
      })
    } catch (e) {
      setErroServidor(e.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      <MensagemErro titulo="Não foi possível salvar">{erroServidor}</MensagemErro>

      <div className="grid gap-2">
        <Label htmlFor="titulo">Título *</Label>
        <Input
          id="titulo"
          name="titulo"
          placeholder="Ex.: Criar tela de login"
          value={valores.titulo}
          onChange={handleChange}
          aria-invalid={!!erros.titulo}
          aria-describedby="titulo-erro"
          autoFocus
        />
        <ErroCampo id="titulo-erro">{erros.titulo}</ErroCampo>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="descricao">Descrição</Label>
        <Textarea
          id="descricao"
          name="descricao"
          placeholder="Detalhes da tarefa..."
          rows={4}
          value={valores.descricao}
          onChange={handleChange}
          aria-invalid={!!erros.descricao}
          aria-describedby="descricao-erro"
        />
        <div className="flex justify-between">
          <ErroCampo id="descricao-erro">{erros.descricao}</ErroCampo>
          <span className="ml-auto text-xs text-muted-foreground">
            {valores.descricao.length}/1000
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="prioridade">Prioridade</Label>
          <Select value={valores.prioridade} onValueChange={(v) => alterar('prioridade', v)}>
            <SelectTrigger id="prioridade" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORIDADES.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.titulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="esforco">Esforço estimado</Label>
          <Select
            value={valores.esforco ? String(valores.esforco) : SEM_ESFORCO}
            onValueChange={(v) => alterar('esforco', v === SEM_ESFORCO ? '' : v)}
          >
            <SelectTrigger id="esforco" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM_ESFORCO}>Não estimado</SelectItem>
              {ESFORCOS.map((pontos) => (
                <SelectItem key={pontos} value={String(pontos)}>
                  {pontos} {pontos === 1 ? 'ponto' : 'pontos'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="status">Status</Label>
          <Select value={valores.status} onValueChange={alterarStatus}>
            <SelectTrigger id="status" className="w-full">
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
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="responsavel_id">Responsável</Label>
          <Select
            value={valores.responsavel_id ? String(valores.responsavel_id) : SEM_RESPONSAVEL}
            onValueChange={(v) => alterar('responsavel_id', v === SEM_RESPONSAVEL ? '' : v)}
          >
            <SelectTrigger id="responsavel_id" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM_RESPONSAVEL}>Sem responsável</SelectItem>
              {usuarios.map((u) => (
                <SelectItem key={u.id} value={String(u.id)}>
                  {u.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="sprint_id">Sprint</Label>
          <Select
            value={valores.sprint_id ? String(valores.sprint_id) : SEM_SPRINT}
            onValueChange={(v) => alterar('sprint_id', v === SEM_SPRINT ? '' : v)}
            disabled={valores.status === 'backlog'}
          >
            <SelectTrigger id="sprint_id" className="w-full" aria-describedby="sprint-ajuda">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SEM_SPRINT}>Sem sprint</SelectItem>
              {sprints
                // Sprints encerradas só aparecem se já for a sprint da tarefa
                .filter((s) => s.situacao !== 'encerrada' || String(s.id) === String(valores.sprint_id))
                .map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.nome} · {SITUACOES_SPRINT[s.situacao]} ({formatarDia(s.data_inicio)})
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {valores.status === 'backlog' && (
            <p id="sprint-ajuda" className="text-xs text-muted-foreground">
              Tarefas no Backlog não pertencem a uma sprint.
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={enviando}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={enviando}>
          {enviando ? 'Salvando...' : textoBotao}
        </Button>
      </div>
    </form>
  )
}
