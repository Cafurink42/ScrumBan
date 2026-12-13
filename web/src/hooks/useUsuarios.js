import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

// Lista de usuários (para selects de responsável, filtros etc.)
export function useUsuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let ignorar = false
    api.usuarios
      .listar()
      .then((dados) => !ignorar && setUsuarios(dados))
      .catch((e) => !ignorar && setErro(e.message))
      .finally(() => !ignorar && setCarregando(false))
    return () => {
      ignorar = true
    }
  }, [])

  return { usuarios, carregando, erro }
}
