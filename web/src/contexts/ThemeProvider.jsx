import { useEffect, useState } from 'react'
import { ThemeContext } from '@/contexts/theme-context'

const CHAVE = 'tema' // chave no localStorage

// Tema inicial: o que o usuário escolheu antes ou, se nunca escolheu,
// o tema do sistema operacional.
function temaInicial() {
  const salvo = localStorage.getItem(CHAVE)
  if (salvo === 'claro' || salvo === 'escuro') return salvo
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'
}

// O dark mode do Tailwind/shadcn funciona pela classe "dark" no <html>:
// as variáveis de cor de `.dark` (index.css) passam a valer.
export default function ThemeProvider({ children }) {
  const [tema, setTema] = useState(temaInicial)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', tema === 'escuro')
    // Faz os controles nativos (scrollbar, <input type="date">) seguirem o tema
    document.documentElement.style.colorScheme = tema === 'escuro' ? 'dark' : 'light'
    localStorage.setItem(CHAVE, tema)
  }, [tema])

  function alternarTema() {
    setTema((atual) => (atual === 'escuro' ? 'claro' : 'escuro'))
  }

  return <ThemeContext.Provider value={{ tema, alternarTema }}>{children}</ThemeContext.Provider>
}
