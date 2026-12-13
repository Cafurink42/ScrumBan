import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Carregando, MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import UserAvatar from '@/components/UserAvatar'
import { useAuth } from '@/hooks/useAuth'
import { useUsuarios } from '@/hooks/useUsuarios'

export default function Usuarios() {
  const { usuario } = useAuth()
  const { usuarios, carregando, erro } = useUsuarios()

  return (
    <PageContainer
      titulo="Usuários"
      descricao="Pessoas da equipe. Novos usuários entram pela tela de cadastro."
    >
      <MensagemErro>{erro}</MensagemErro>
      <Card>
        <CardContent>
          {carregando ? (
            <Carregando />
          ) : (
            <ul className="grid gap-3">
              {usuarios.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <UserAvatar usuario={u} className="size-8" />
                  <div className="grid flex-1">
                    <Link
                      to={`/?responsavel=${u.id}`}
                      className="text-sm font-medium hover:underline"
                      title="Ver tarefas deste responsável"
                    >
                      {u.nome}
                    </Link>
                    <span className="text-xs text-muted-foreground">{u.email}</span>
                  </div>
                  {usuario.id === u.id && <Badge variant="secondary">Você</Badge>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
