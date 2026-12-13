import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { MensagemErro } from '@/components/Feedback'

// PRONTO — modal "Tem certeza que deseja excluir?".
// (Não precisa alterar este arquivo: quem controla o modal é a página.)
//
// Props:
//  - tarefa: a tarefa a excluir, ou null (modal fechado)
//  - onCancelar(): chamado ao fechar sem excluir
//  - onConfirmar(): função ASSÍNCRONA que exclui de fato.
//      Enquanto ela roda, os botões ficam desabilitados.
//      Se ela lançar um erro, a mensagem aparece no modal.
export default function ConfirmarExclusao({ tarefa, onCancelar, onConfirmar }) {
  return (
    <AlertDialog open={!!tarefa} onOpenChange={(aberto) => !aberto && onCancelar()}>
      <AlertDialogContent>
        {/* O conteúdo é recriado a cada abertura, então o erro/estado sempre começa zerado */}
        {tarefa && <Conteudo tarefa={tarefa} onConfirmar={onConfirmar} />}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Conteudo({ tarefa, onConfirmar }) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState(null)

  async function confirmar(evento) {
    // Por padrão o AlertDialog fecha ao clicar. Impedimos para esperar a API:
    // quem fecha é a página, depois que a exclusão der certo.
    evento.preventDefault()
    setExcluindo(true)
    setErro(null)
    try {
      await onConfirmar()
    } catch (e) {
      setErro(e.message)
      setExcluindo(false)
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>Excluir tarefa?</AlertDialogTitle>
        <AlertDialogDescription>
          A tarefa <strong>#{tarefa.id} · {tarefa.titulo}</strong> será excluída junto com seus
          comentários e histórico. Essa ação não pode ser desfeita.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <MensagemErro titulo="Não foi possível excluir">{erro}</MensagemErro>

      <AlertDialogFooter>
        <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
        <AlertDialogAction variant="destructive" onClick={confirmar} disabled={excluindo}>
          {excluindo ? 'Excluindo...' : 'Excluir'}
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  )
}
