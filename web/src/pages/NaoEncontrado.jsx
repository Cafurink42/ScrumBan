import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export default function NaoEncontrado() {
  return (
    <main className="grid place-items-center gap-4 p-16 text-center">
      <p className="text-5xl font-bold text-muted-foreground">404</p>
      <p>Página ou tarefa não encontrada.</p>
      <Button asChild>
        <Link to="/">Voltar para o quadro</Link>
      </Button>
    </main>
  )
}
