import { Button } from '../../core/ui/actions/Button'
import { Avatar } from '../../core/ui/content/Avatar'
import { Card } from '../../core/ui/content/Card'
import { Menu } from '../../core/ui/layers/Menu'
import type { GalleryRow } from './useGalleryView'

export interface CharacterCardActions {
  onPlay: () => void
  onResume: () => void
  onEdit: () => void
  onPrint: () => void
  onDuplicate: () => void
  onExport: () => void
  /** Pede a confirmação: excluir não se desfaz. */
  onDelete: () => void
}

/** O que falta para fechar a ficha, contado em etapas. */
function formatMissing(steps: number): string {
  return steps === 1 ? 'Falta 1 etapa' : `Faltam ${steps} etapas`
}

/**
 * A ficha na lista de personagens (DESIGN.md, "Personagens (o início)"): o avatar com o emblema do
 * sistema, o nome, o resumo e o que falta, em `warning`. Uma ação principal, "Jogar" na ficha que pode
 * ir para o jogo e "Continuar" nas outras, e o resto no "⋯". O nome de cada botão leva o da ficha: na
 * lista dos botões do leitor de tela, "Jogar" sozinho se repetiria sem dizer de quem.
 *
 * O "Jogar" não é dourado: o dourado da tela é o "Novo personagem", e cada tela tem um destaque só.
 * O cartão leva `data-card`, para o foco achar a ficha vizinha quando esta é excluída.
 */
export function CharacterCard({ row, actions }: { row: GalleryRow; actions: CharacterCardActions }) {
  const { name, facets } = row.entry
  return (
    <Card as="li" data-card={row.key} className="flex items-center gap-2.5">
      <Avatar emblem={row.system.appearance.emblem} />
      <div className="min-w-0 flex-1 wrap-break-word">
        <p className="font-semibold">{name}</p>
        <p className="text-small text-ink-muted">{row.summary}</p>
        {facets.missingCount > 0 && <p className="text-meta text-warning">{formatMissing(facets.missingCount)}</p>}
      </div>
      {row.playable ? (
        <Button aria-label={`Jogar: ${name}`} onClick={actions.onPlay}>
          Jogar
        </Button>
      ) : (
        <Button aria-label={`Continuar: ${name}`} onClick={actions.onResume}>
          Continuar
        </Button>
      )}
      <Menu
        label={`Mais ações: ${name}`}
        items={[
          { label: 'Editar ficha', onSelect: actions.onEdit },
          { label: 'Imprimir / PDF', onSelect: actions.onPrint },
          { label: 'Duplicar', onSelect: actions.onDuplicate },
          { label: 'Exportar', onSelect: actions.onExport },
          { label: 'Excluir', onSelect: actions.onDelete, danger: true },
        ]}
      />
    </Card>
  )
}
