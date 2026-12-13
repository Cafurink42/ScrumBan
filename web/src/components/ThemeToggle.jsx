import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

// Botão que alterna entre tema claro e escuro
export default function ThemeToggle({ className }) {
  const { tema, alternarTema } = useTheme()
  const escuro = tema === 'escuro'
  const rotulo = escuro ? 'Usar tema claro' : 'Usar tema escuro'

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={alternarTema}
      aria-label={rotulo}
      title={rotulo}
      className={cn(className)}
    >
      {escuro ? <Sun /> : <Moon />}
    </Button>
  )
}
