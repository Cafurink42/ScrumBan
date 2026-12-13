import { Badge } from '@/components/ui/badge'
import { tituloPrioridade } from '@/lib/constants'

const CORES = {
  baixa: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  media: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  alta: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  urgente: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function PriorityBadge({ prioridade }) {
  return (
    <Badge variant="secondary" className={CORES[prioridade]}>
      {tituloPrioridade(prioridade)}
    </Badge>
  )
}
