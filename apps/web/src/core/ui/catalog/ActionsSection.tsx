import { useState } from 'react'
import { ArrowLeft, Check, CircleHelp, Ellipsis, Undo2, X } from 'lucide-react'
import { Button, type ButtonVariant } from '../actions/Button'
import { CardButton } from '../actions/CardButton'
import { IconButton } from '../actions/IconButton'
import { LinkButton } from '../actions/LinkButton'
import { ToggleButton } from '../actions/ToggleButton'
import { SystemEmblem } from '../content/SystemEmblem'
import { LiveRegion } from '../layers/LiveRegion'
import { ActionsChips } from './ActionsChips'
import { CatalogGroup } from './CatalogGroup'

const VARIANTS: { variant: ButtonVariant; name: string; label: string; reason: string }[] = [
  { variant: 'primary', name: 'Principal', label: 'Continuar', reason: 'Falta escolher 2 perícias.' },
  { variant: 'secondary', name: 'Secundário', label: 'Imprimir', reason: 'A ficha ainda não está pronta.' },
  { variant: 'ghost', name: 'Fantasma', label: 'Desmarcar', reason: 'Nenhuma escolha marcada.' },
  { variant: 'danger', name: 'Perigo', label: 'Excluir personagem', reason: 'A ficha está aberta no jogo.' },
]

const ICONS = [
  { label: 'Voltar', Icon: ArrowLeft },
  { label: 'Fechar', Icon: X },
  { label: 'Mais ações: Borin', Icon: Ellipsis },
  { label: 'Desfazer', Icon: Undo2 },
] as const

/** O que o apagado diz à vista, ligado ao botão pelo `aria-describedby`. */
function Reason({ id, children }: { id: string; children: string }) {
  return (
    <p id={id} className="text-meta text-ink-faint">
      {children}
    </p>
  )
}

/** A Ajuda, que liga e desliga de verdade aqui. */
function HelpToggle({ startPressed }: { startPressed: boolean }) {
  const [pressed, setPressed] = useState(startPressed)
  return (
    <ToggleButton pressed={pressed} onPressedChange={setPressed} icon={<CircleHelp size={18} strokeWidth={1.75} />}>
      Ajuda
    </ToggleButton>
  )
}

/**
 * Os botões (DESIGN.md, Ações), em cada estado: o normal, com ícone e apagado, com o motivo. O passar
 * do mouse e o foco se conferem passando o mouse e com o Tab.
 */
export function ActionsSection() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Button">
        <ul className="space-y-3">
          {VARIANTS.map(({ variant, name, label, reason }) => (
            <li key={variant} className="space-y-2 rounded-card border border-line bg-surface p-3">
              <p className="text-small font-medium text-ink">{name}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant={variant}>{label}</Button>
                <Button variant={variant} icon={<Check size={18} strokeWidth={1.75} />}>
                  {label}
                </Button>
                <Button variant={variant} disabled aria-describedby={`motivo-${variant}`}>
                  {label}
                </Button>
              </div>
              <Reason id={`motivo-${variant}`}>{`Apagado: ${reason}`}</Reason>
            </li>
          ))}
        </ul>
        <div className="max-w-sm rounded-card border border-line bg-surface p-3">
          <Button variant="primary" block>
            Concluir a ficha
          </Button>
        </div>
      </CatalogGroup>

      <CatalogGroup title="IconButton">
        <div className="space-y-2 rounded-card border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center gap-1">
            {ICONS.map(({ label, Icon }) => (
              <IconButton key={label} label={label}>
                <Icon size={22} strokeWidth={1.75} />
              </IconButton>
            ))}
            <IconButton label="Desfazer" disabled aria-describedby="motivo-icone">
              <Undo2 size={22} strokeWidth={1.75} />
            </IconButton>
          </div>
          <Reason id="motivo-icone">O último apagado: nada a desfazer.</Reason>
        </div>
      </CatalogGroup>

      <CatalogGroup title="LinkButton">
        <div className="space-y-2 rounded-card border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center gap-x-6">
            <LinkButton>Trocar de classe</LinkButton>
            <LinkButton>Alterar</LinkButton>
            <LinkButton disabled aria-describedby="motivo-link">
              Recomeçar a distribuição
            </LinkButton>
          </div>
          <Reason id="motivo-link">O último apagado: nenhum ponto distribuído.</Reason>
        </div>
      </CatalogGroup>

      <CatalogGroup title="ToggleButton">
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-3">
          <HelpToggle startPressed={false} />
          <HelpToggle startPressed />
        </div>
      </CatalogGroup>

      <CatalogGroup title="CardButton">
        <SystemCards />
      </CatalogGroup>

      <ActionsChips />
    </div>
  )
}

/** A folha "Novo personagem": um cartão por sistema, que age no toque, sem marcar nada. */
function SystemCards() {
  const [touched, setTouched] = useState('')
  const [turn, setTurn] = useState(0)
  const touch = (name: string) => () => {
    setTouched(`Você tocou: ${name}. Em Personagens, o toque cria a ficha e abre o criador.`)
    setTurn(n => n + 1)
  }
  return (
    <div className="max-w-md space-y-2">
      <CardButton
        icon={<SystemEmblem emblem="d20" />}
        name="D&D 5e"
        line="Fantasia medieval, com as regras do Livro do Jogador de 2014."
        onClick={touch('D&D 5e')}
      />
      <CardButton
        icon={<SystemEmblem emblem="sigil" />}
        name="Ordem Paranormal"
        line="Investigação e horror paranormal, com as regras do livro de Ordem."
        onClick={touch('Ordem Paranormal')}
      />
      <LiveRegion turn={turn} className="text-small text-ink-muted">
        {touched}
      </LiveRegion>
    </div>
  )
}
