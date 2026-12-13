import { Link, NavLink } from 'react-router'
import { ChevronDown, LogOut, Plus, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import ThemeToggle from '@/components/ThemeToggle'
import UserAvatar from '@/components/UserAvatar'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

function MenuLink({ to, children }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        cn(
          'rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground',
          isActive && 'bg-muted font-medium text-foreground'
        )
      }
    >
      {children}
    </NavLink>
  )
}

export default function Header() {
  const { usuario, sair } = useAuth()

  return (
    <header className="shrink-0 border-b bg-background">
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-6">
          <Link to="/" className="text-lg font-bold">
            Gestor de Tarefas
          </Link>
          <nav className="flex gap-1">
            <MenuLink to="/">Quadro</MenuLink>
            <MenuLink to="/tarefas">Tarefas</MenuLink>
            <MenuLink to="/sprints/nova">Nova sprint</MenuLink>
            <MenuLink to="/usuarios">Usuários</MenuLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button asChild>
            <Link to="/tarefas/nova">
              <Plus /> Nova tarefa
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2">
                <UserAvatar usuario={usuario} />
                <span className="hidden sm:inline">{usuario.nome}</span>
                <ChevronDown className="text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="grid">
                <span>{usuario.nome}</span>
                <span className="text-xs font-normal text-muted-foreground">{usuario.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/perfil">
                  <UserRound /> Meu perfil
                </Link>
              </DropdownMenuItem>
              {/* Ao sair, a <RotaProtegida> leva para /login automaticamente */}
              <DropdownMenuItem onSelect={sair}>
                <LogOut /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
