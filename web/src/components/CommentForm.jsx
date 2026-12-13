import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErroCampo } from '@/components/Feedback'
import { useAuth } from '@/hooks/useAuth'

// Formulário controlado de novo comentário.
// `onSubmit(texto)` é assíncrona; se der certo, o campo é limpo.
export default function CommentForm({ onSubmit }) {
  const { usuario } = useAuth()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function handleSubmit(evento) {
    evento.preventDefault()
    if (!texto.trim()) {
      setErro('Escreva um comentário.')
      return
    }

    setEnviando(true)
    setErro(null)
    try {
      await onSubmit(texto.trim())
      setTexto('')
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-2">
      <Label htmlFor="comentario" className="sr-only">
        Novo comentário
      </Label>
      <Textarea
        id="comentario"
        name="texto"
        placeholder={`Comentar como ${usuario.nome}...`}
        rows={2}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value)
          if (erro) setErro(null)
        }}
        aria-invalid={!!erro}
        aria-describedby="comentario-erro"
      />
      <div className="flex items-start justify-between gap-2">
        <ErroCampo id="comentario-erro">{erro}</ErroCampo>
        <Button type="submit" size="sm" className="ml-auto" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Comentar'}
        </Button>
      </div>
    </form>
  )
}
