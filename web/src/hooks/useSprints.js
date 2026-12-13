import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

// Lista de sprints (mais recentes primeiro), cada uma com `situacao`:
// 'planejada' | 'ativa' | 'encerrada'
export function useSprints() {
  const [sprints, setSprints] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let ignorar = false
    api.sprints
      .listar()
      .then((dados) => !ignorar && setSprints(dados))
      .catch((e) => !ignorar && setErro(e.message))
      .finally(() => !ignorar && setCarregando(false))
    return () => {
      ignorar = true
    }
  }, [])

  const sprintAtiva = sprints.find((s) => s.situacao === 'ativa') ?? null

  return { sprints, sprintAtiva, carregando, erro }
}
