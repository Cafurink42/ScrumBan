import { Gauge } from 'lucide-react'
import { cn } from '@/lib/utils'

// Mostra o esforço estimado da tarefa ("4 pts") ou "—" se não estimado
export default function EsforcoBadge({ esforco, className }) {
  return (
    <span
      className={cn('flex items-center gap-1 text-xs text-muted-foreground tabular-nums', className)}
      title={esforco ? `Esforço estimado: ${esforco} pontos` : 'Esforço não estimado'}
    >
      <Gauge className="size-3.5" />
      {esforco ? `${esforco} pts` : '—'}
    </span>
  )
}
