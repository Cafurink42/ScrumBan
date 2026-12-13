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

const VAZIO = { nome: '', email: '', senha: '', confirmarSenha: '' }
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validar({ nome, email, senha, confirmarSenha }) {
  const erros = {}
  if (!nome.trim()) erros.nome = 'Informe o nome.'
  if (!email.trim()) erros.email = 'Informe o email.'
  else if (!REGEX_EMAIL.test(email.trim())) erros.email = 'Email inválido.'
  if (senha.length < 2) erros.senha = 'A senha precisa ter pelo menos 2 caracteres.'
  if (confirmarSenha !== senha) erros.confirmarSenha = 'As senhas não conferem.'
  return erros
}

// Campo reutilizável: label + input + mensagem de erro
function Campo({ id, label, erro, ...props }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        aria-invalid={!!erro}
        aria-describedby={`${id}-erro`}
        {...props}
      />
      <ErroCampo id={`${id}-erro`}>{erro}</ErroCampo>
    </div>
  )
}

export default function Cadastro() {
  const { cadastrar } = useAuth()
  const location = useLocation()

  const [valores, setValores] = useState(VAZIO)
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
      // confirmarSenha é só do front, não vai para a API
      await cadastrar({
        nome: valores.nome.trim(),
        email: valores.email.trim(),
        senha: valores.senha,
      })
      // Já fica logado; a <RotaPublica> redireciona para o quadro
    } catch (e) {
      setErroServidor(e.message)
      setEnviando(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Criar conta</CardTitle>
        <CardDescription>Preencha seus dados para começar.</CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="grid gap-4">
          <MensagemErro titulo="Não foi possível cadastrar">{erroServidor}</MensagemErro>

          <Campo
            id="nome"
            label="Nome"
            autoComplete="name"
            placeholder="Maria Silva"
            value={valores.nome}
            onChange={handleChange}
            erro={erros.nome}
            autoFocus
          />
          <Campo
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="maria@exemplo.com"
            value={valores.email}
            onChange={handleChange}
            erro={erros.email}
          />
          <Campo
            id="senha"
            label="Senha"
            type="password"
            autoComplete="new-password"
            value={valores.senha}
            onChange={handleChange}
            erro={erros.senha}
          />
          <Campo
            id="confirmarSenha"
            label="Confirmar senha"
            type="password"
            autoComplete="new-password"
            value={valores.confirmarSenha}
            onChange={handleChange}
            erro={erros.confirmarSenha}
          />
        </CardContent>

        <CardFooter className="mt-6 flex-col gap-3 border-t">
          <Button type="submit" className="w-full" disabled={enviando}>
            {enviando ? 'Criando conta...' : 'Criar conta'}
          </Button>
          <p className="text-sm text-muted-foreground">
            Já tem conta?{' '}
            <Link to="/login" state={location.state} className="font-medium text-foreground underline">
              Entrar
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
