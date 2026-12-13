import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

// Busca uma tarefa pelo id sempre que o id mudar.
// Devolve também `setTarefa` para a página atualizar os dados localmente.
export function useTarefa(id) {
  const [tarefa, setTarefa] = useState(null)
  const [erro, setErro] = useState(null)
  const [carregadoId, setCarregadoId] = useState(null) // id da última resposta recebida

  useEffect(() => {
    let ignorar = false // evita usar uma resposta "velha" se o id mudar no meio do caminho

    api.tarefas
      .buscar(id)
      .then((dados) => {
        if (ignorar) return
        setTarefa(dados)
        setErro(null)
      })
      .catch((e) => {
        if (ignorar) return
        setTarefa(null)
        setErro(e)
      })
      .finally(() => !ignorar && setCarregadoId(id))

    return () => {
      ignorar = true
    }
  }, [id])

  // "Carregando" é derivado: ainda não chegou a resposta para o id atual
  const carregando = carregadoId !== id

  return { tarefa, setTarefa, carregando, erro }
}
