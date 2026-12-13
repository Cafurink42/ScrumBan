import { AlertCircle, Loader2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <p className="flex items-center gap-2 p-6 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" /> {texto}
    </p>
  )
}

export function MensagemErro({ titulo = 'Algo deu errado', children }) {
  if (!children) return null
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>{titulo}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

// Mensagem de erro abaixo de um campo de formulário
export function ErroCampo({ id, children }) {
  if (!children) return null
  return (
    <p id={id} className="text-xs text-destructive">
      {children}
    </p>
  )
}
