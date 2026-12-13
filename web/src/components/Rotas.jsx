import { Navigate, Outlet, useLocation } from 'react-router'
import { Carregando } from '@/components/Feedback'
import ThemeToggle from '@/components/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'

// Só deixa passar quem está logado; senão manda para /login
// guardando a página de origem para voltar depois do login.
export function RotaProtegida() {
  const { usuario, verificando } = useAuth()
  const location = useLocation()

  if (verificando) return <Carregando texto="Verificando sessão..." />
  if (!usuario) return <Navigate to="/login" replace state={{ de: location }} />
  return <Outlet />
}

// Login e cadastro: quem já está logado é redirecionado para dentro do app.
export function RotaPublica() {
  const { usuario, verificando } = useAuth()
  const location = useLocation()

  if (verificando) return <Carregando texto="Verificando sessão..." />
  if (usuario) {
    const destino = location.state?.de?.pathname ?? '/'
    return <Navigate to={destino} replace />
  }

  return (
    <main className="relative grid min-h-dvh place-items-center bg-muted/40 p-4">
      <ThemeToggle className="absolute top-4 right-4" />
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </main>
  )
}
