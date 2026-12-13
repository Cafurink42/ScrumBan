import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

function iniciais(nome) {
  return nome
    .split(' ')
    .map((parte) => parte[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// Mostra a foto do usuário; enquanto ela carrega (ou se não houver foto),
// mostra as iniciais do nome.
export default function UserAvatar({ usuario, className, classNameIniciais = 'text-[10px]' }) {
  if (!usuario) {
    return (
      <Avatar className={cn('size-6', className)} title="Sem responsável">
        <AvatarFallback className={classNameIniciais}>?</AvatarFallback>
      </Avatar>
    )
  }

  return (
    <Avatar className={cn('size-6', className)} title={usuario.nome}>
      {usuario.foto_url && <AvatarImage src={usuario.foto_url} alt={`Foto de ${usuario.nome}`} />}
      <AvatarFallback className={classNameIniciais}>{iniciais(usuario.nome)}</AvatarFallback>
    </Avatar>
  )
}
