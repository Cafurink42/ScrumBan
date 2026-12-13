import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/components/UserAvatar'
import { useAuth } from '@/hooks/useAuth'
import { formatarData } from '@/lib/format'

// Cada usuário só pode excluir os próprios comentários.
export default function CommentList({ comentarios, onDelete }) {
  const { usuario } = useAuth()

  if (comentarios.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum comentário ainda.</p>
  }

  return (
    <ul className="grid gap-4">
      {comentarios.map((c) => (
        <li key={c.id} className="group flex gap-2">
          <UserAvatar usuario={c.autor} className="mt-0.5" />
          <div className="grid flex-1 gap-0.5">
            <p className="text-xs">
              <span className="font-medium">{c.autor.nome}</span>{' '}
              <span className="text-muted-foreground">· {formatarData(c.criado_em)}</span>
            </p>
            <p className="text-sm whitespace-pre-wrap">{c.texto}</p>
          </div>
          {usuario.id === c.autor.id && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              onClick={() => onDelete(c.id)}
              aria-label="Excluir comentário"
            >
              <Trash2 />
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
