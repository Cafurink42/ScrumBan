import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ErroCampo, MensagemErro } from '@/components/Feedback'
import { useAuth } from '@/hooks/useAuth'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validar({ email, senha }) {
  const erros = {}
  if (!email.trim()) erros.email = 'Informe o email.'
  else if (!REGEX_EMAIL.test(email.trim())) erros.email = 'Email inválido.'
  if (!senha) erros.senha = 'Informe a senha.'
  return erros
}

export default function Login() {
  const { entrar } = useAuth()
  const location = useLocation()

  const [valores, setValores] = useState({ email: '', senha: '' })
  const [erros, setErros] = useState({})
  const [erroServidor, setErroServidor] = useState(null)
  const [enviando, setEnviando] = useState(false)

  function handleChange(evento) {
    const { name, value } = evento.target
    setValores((anteriores) => ({ ...anteriores, [name]: value }))
    if (erros[name]) setErros((anteriores) => ({ ...anteriores, [name]: undefined }))
  }

  async function handleSubmit(evento) {
    evento.preventDefault()

    const novosErros = validar(valores)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    setEnviando(true)
    setErroServidor(null)
    try {
      await entrar(valores.email.trim(), valores.senha)
      // Não precisa navegar: a <RotaPublica> redireciona quem está logado
    } catch (e) {
      setErroServidor(e.message)
      setEnviando(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Entrar</CardTitle>
        <CardDescription>Acesse o Gestor de Tarefas.</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="grid gap-4">
          <MensagemErro titulo="Não foi possível entrar">{erroServidor}</MensagemErro>

          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              value={valores.email}
              onChange={handleChange}
              aria-invalid={!!erros.email}
              aria-describedby="email-erro"
              autoFocus
            />
            <ErroCampo id="email-erro">{erros.email}</ErroCampo>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="senha">Senha</Label>
            <Input
              id="senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              value={valores.senha}
              onChange={handleChange}
              aria-invalid={!!erros.senha}
              aria-describedby="senha-erro"
            />
            <ErroCampo id="senha-erro">{erros.senha}</ErroCampo>
          </div>
        </CardContent>

        <CardFooter className="mt-6 flex-col gap-3 border-t">
          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </Button>
          <p className="text-sm text-muted-foreground">
            Não tem conta?{' '}
            <Link to="/cadastro" state={location.state} className="font-medium text-foreground underline">
              Cadastre-se
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
