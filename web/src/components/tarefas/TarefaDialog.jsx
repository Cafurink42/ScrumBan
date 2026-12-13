import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import TaskForm from '@/components/TaskForm'

// PRONTO — modal com o formulário de tarefa, usado para CRIAR e para EDITAR.
// (Não precisa alterar este arquivo: quem controla o modal é a página.)
//
// Props:
//  - aberto: true/false — se o modal está visível
//  - onOpenChange(aberto): chamado quando o modal pede para abrir/fechar
//                          (botão X, tecla Esc, clique fora, botão Cancelar)
//  - tarefa: a tarefa sendo editada, ou null para criar uma nova
//  - onSalvar(dados): função ASSÍNCRONA chamada com os dados já validados.
//      Se ela lançar um erro (ex.: a API respondeu 400), a mensagem aparece
//      dentro do formulário e o modal continua aberto.
export default function TarefaDialog({ aberto, onOpenChange, tarefa, onSalvar }) {
  const editando = !!tarefa

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editando ? 'Editar tarefa' : 'Nova tarefa'}</DialogTitle>
          <DialogDescription>
            {editando
              ? `#${tarefa.id} · ${tarefa.titulo}`
              : 'Preencha os dados da nova tarefa.'}
          </DialogDescription>
        </DialogHeader>

        <TaskForm
          // `key` diferente = formulário novo (zera os campos ao trocar de tarefa)
          key={tarefa?.id ?? 'nova'}
          valoresIniciais={editando ? paraValoresDoFormulario(tarefa) : undefined}
          onSubmit={onSalvar}
          onCancel={() => onOpenChange(false)}
          textoBotao={editando ? 'Salvar alterações' : 'Criar tarefa'}
        />
      </DialogContent>
    </Dialog>
  )
}

// A API devolve objetos ({ responsavel: { id, nome } }); o formulário
// trabalha com strings ({ responsavel_id: '2' }).
function paraValoresDoFormulario(tarefa) {
  return {
    titulo: tarefa.titulo,
    descricao: tarefa.descricao ?? '',
    prioridade: tarefa.prioridade,
    esforco: tarefa.esforco ? String(tarefa.esforco) : '',
    status: tarefa.status,
    responsavel_id: tarefa.responsavel ? String(tarefa.responsavel.id) : '',
    sprint_id: tarefa.sprint ? String(tarefa.sprint.id) : '',
  }
}
