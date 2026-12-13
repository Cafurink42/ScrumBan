// O SQLite grava datas em UTC no formato "2026-11-24 17:53:05".
// Convertendo para Date e exibindo no fuso/idioma do navegador.
export function formatarData(texto) {
  if (!texto) return ''
  const data = new Date(texto.replace(' ', 'T') + 'Z')
  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

// Datas "puras" da sprint ("2026-11-21") → "21/11/2026".
// Não usamos new Date() aqui para não sofrer com fuso horário.
export function formatarDia(texto) {
  if (!texto) return ''
  const [ano, mes, dia] = texto.split('-')
  return `${dia}/${mes}/${ano}`
}

// Quantos dias faltam (a partir de hoje) até a data "AAAA-MM-DD"
export function diasAte(texto) {
  const hoje = new Date()
  const inicioHoje = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const [ano, mes, dia] = texto.split('-').map(Number)
  return Math.round((Date.UTC(ano, mes - 1, dia) - inicioHoje) / 86_400_000)
}
