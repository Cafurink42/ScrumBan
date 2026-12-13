import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

// Moldura padrão das páginas internas: link de voltar + título + conteúdo
export default function PageContainer({
  titulo,
  descricao,
  voltarPara = '/',
  acoes,
  className,
  children,
}) {
  return (
    <main className={cn('mx-auto grid w-full max-w-3xl gap-6 p-6', className)}>
      <div className="grid gap-3">
        <Link
          to={voltarPara}
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Voltar
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <h1 className="text-2xl font-bold">{titulo}</h1>
            {descricao && <p className="text-sm text-muted-foreground">{descricao}</p>}
          </div>
          {acoes && <div className="flex gap-2">{acoes}</div>}
        </div>
      </div>
      {children}
    </main>
  )
}
