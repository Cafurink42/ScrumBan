import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MensagemErro } from '@/components/Feedback'
import PageContainer from '@/components/PageContainer'
import UserAvatar from '@/components/UserAvatar'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/lib/api'

// Mesmas regras da API (api/src/fotos.js). Validar aqui evita enviar à toa,
// mas quem decide de verdade é o backend.
const TIPOS_ACEITOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const TAMANHO_MAXIMO = 2 * 1024 * 1024 // 2 MB

function validarArquivo(arquivo) {
  if (!TIPOS_ACEITOS.includes(arquivo.type)) return 'Escolha uma imagem PNG, JPG, WEBP ou GIF.'
  if (arquivo.size > TAMANHO_MAXIMO) return 'A imagem pode ter no máximo 2 MB.'
  return null
}

export default function Perfil() {
  const { usuario, atualizarUsuario } = useAuth()
  const inputRef = useRef(null)

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState(null)

  async function handleArquivo(evento) {
    const arquivo = evento.target.files?.[0]
    // Limpa o input para conseguir escolher o MESMO arquivo de novo depois
    evento.target.value = ''
    if (!arquivo) return

    const erroValidacao = validarArquivo(arquivo)
    setErro(erroValidacao)
    if (erroValidacao) return

    setEnviando(true)
    try {
      const atualizado = await api.usuarios.enviarFoto(arquivo)
      atualizarUsuario(atualizado) // o avatar do cabeçalho muda na hora
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  async function removerFoto() {
    setErro(null)
    setEnviando(true)
    try {
      const atualizado = await api.usuarios.removerFoto()
      atualizarUsuario(atualizado)
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <PageContainer titulo="Meu perfil" descricao="Sua foto aparece no cabeçalho, nas tarefas e nos comentários.">
      <Card>
        <CardHeader>
          <CardTitle>Foto de perfil</CardTitle>
          <CardDescription>PNG, JPG, WEBP ou GIF, com até 2 MB.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <MensagemErro titulo="Não foi possível atualizar a foto">{erro}</MensagemErro>

          <div className="flex flex-wrap items-center gap-6">
            <UserAvatar
              usuario={usuario}
              className="size-24"
              classNameIniciais="text-2xl"
            />

            <div className="grid gap-1">
              <span className="font-medium">{usuario.nome}</span>
              <span className="text-sm text-muted-foreground">{usuario.email}</span>

              <div className="mt-2 flex flex-wrap gap-2">
                {/* O input de arquivo fica escondido; o botão "clica" nele */}
                <input
                  ref={inputRef}
                  type="file"
                  accept={TIPOS_ACEITOS.join(',')}
                  onChange={handleArquivo}
                  className="hidden"
                />
                <Button type="button" onClick={() => inputRef.current.click()} disabled={enviando}>
                  <Camera />
                  {enviando ? 'Enviando...' : usuario.foto_url ? 'Trocar foto' : 'Enviar foto'}
                </Button>
                {usuario.foto_url && (
                  <Button type="button" variant="outline" onClick={removerFoto} disabled={enviando}>
                    <Trash2 /> Remover
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}
