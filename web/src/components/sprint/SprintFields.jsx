import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ErroCampo } from '@/components/Feedback'

// Campos da sprint. Componente CONTROLADO: o estado fica na página.
//
// Props:
//  - valores: { nome, objetivo, data_inicio, data_fim }
//  - erros: { nome?, data_inicio?, data_fim? } (mensagens de validação)
//  - onChange(campo, valor): chamado a cada digitação
//  - desabilitado: trava os campos (ex.: enquanto o formulário é enviado)
//
// Dica: <input type="date"> trabalha com o formato "AAAA-MM-DD",
// o mesmo que a API espera.
export default function SprintFields({ valores = {}, erros = {}, onChange, desabilitado = false }) {
  // Um único handler para todos os campos: usa o `name` do input como chave
  function handleChange(evento) {
    const { name, value } = evento.target
    onChange?.(name, value)
  }

  return (
    <fieldset disabled={desabilitado} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="nome">Nome *</Label>
        <Input
          id="nome"
          name="nome"
          value={valores.nome ?? ''}
          onChange={handleChange}
          placeholder="Ex.: Sprint 4"
          aria-invalid={!!erros.nome}
          aria-describedby="nome-erro"
        />
        <ErroCampo id="nome-erro">{erros.nome}</ErroCampo>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="objetivo">Objetivo</Label>
        <Textarea
          id="objetivo"
          name="objetivo"
          value={valores.objetivo ?? ''}
          onChange={handleChange}
          rows={3}
          placeholder="O que a equipe quer entregar nesta sprint?"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="data_inicio">Início *</Label>
          <Input
            id="data_inicio"
            name="data_inicio"
            type="date"
            value={valores.data_inicio ?? ''}
            onChange={handleChange}
            aria-invalid={!!erros.data_inicio}
            aria-describedby="data_inicio-erro"
          />
          <ErroCampo id="data_inicio-erro">{erros.data_inicio}</ErroCampo>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="data_fim">Fim *</Label>
          <Input
            id="data_fim"
            name="data_fim"
            type="date"
            // o navegador já impede escolher um fim antes do início
            min={valores.data_inicio || undefined}
            value={valores.data_fim ?? ''}
            onChange={handleChange}
            aria-invalid={!!erros.data_fim}
            aria-describedby="data_fim-erro"
          />
          <ErroCampo id="data_fim-erro">{erros.data_fim}</ErroCampo>
        </div>
      </div>
    </fieldset>
  )
}
