import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from '@/components/Layout'
import { RotaProtegida, RotaPublica } from '@/components/Rotas'
import AuthProvider from '@/contexts/AuthProvider'
import ThemeProvider from '@/contexts/ThemeProvider'
import Cadastro from '@/pages/Cadastro'
import EditarTarefa from '@/pages/EditarTarefa'
import Home from '@/pages/Home'
import Login from '@/pages/Login'
import NaoEncontrado from '@/pages/NaoEncontrado'
import NovaSprint from '@/pages/NovaSprint'
import NovaTarefa from '@/pages/NovaTarefa'
import Perfil from '@/pages/Perfil'
import TarefaDetalhes from '@/pages/TarefaDetalhes'
import Tarefas from '@/pages/Tarefas'
import Usuarios from '@/pages/Usuarios'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Só para quem NÃO está logado */}
            <Route element={<RotaPublica />}>
              <Route path="login" element={<Login />} />
              <Route path="cadastro" element={<Cadastro />} />
            </Route>

            {/* Só para quem está logado */}
            <Route element={<RotaProtegida />}>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="tarefas" element={<Tarefas />} />
                <Route path="tarefas/nova" element={<NovaTarefa />} />
                <Route path="tarefas/:id" element={<TarefaDetalhes />} />
                <Route path="tarefas/:id/editar" element={<EditarTarefa />} />
                <Route path="sprints/nova" element={<NovaSprint />} />
                <Route path="usuarios" element={<Usuarios />} />
                <Route path="perfil" element={<Perfil />} />
                <Route path="*" element={<NaoEncontrado />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
