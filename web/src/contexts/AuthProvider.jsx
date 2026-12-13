import { useEffect, useState } from 'react'
import { AuthContext } from '@/contexts/auth-context'
import { api, definirAoPerderSessao } from '@/lib/api'
import { lerToken, limparToken, salvarToken } from '@/lib/token'

export default function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  // Se já existe um token salvo, precisamos perguntar à API de quem ele é
  const [verificando, setVerificando] = useState(() => !!lerToken())

  useEffect(() => {
    definirAoPerderSessao(() => setUsuario(null))

    if (!lerToken()) return
    api.auth
      .eu()
      .then(setUsuario)
      .catch(() => limparToken())
      .finally(() => setVerificando(false))
  }, [])

  async function entrar(email, senha) {
    const { token, usuario } = await api.auth.login({ email, senha })
    salvarToken(token)
    setUsuario(usuario)
  }

  async function cadastrar(dados) {
    const { token, usuario } = await api.auth.cadastro(dados)
    salvarToken(token)
    setUsuario(usuario)
  }

  async function sair() {
    try {
      await api.auth.logout()
    } catch {
      // mesmo se a API falhar, desloga localmente
    }
    limparToken()
    setUsuario(null)
  }

  // Depois de editar o perfil (ex.: trocar a foto), atualiza o usuário logado
  // para o avatar do cabeçalho mudar na hora.
  function atualizarUsuario(dados) {
    setUsuario((atual) => ({ ...atual, ...dados }))
  }

  const valor = { usuario, verificando, entrar, cadastrar, sair, atualizarUsuario }

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}
