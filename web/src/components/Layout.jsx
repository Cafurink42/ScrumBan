import { Outlet } from 'react-router'
import Header from '@/components/Header'

// Estrutura das páginas logadas: header fixo + conteúdo ocupando o resto da tela.
// <Outlet /> renderiza a rota atual.
export default function Layout() {
  return (
    <div className="flex h-dvh flex-col bg-background">
      <Header />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  )
}
