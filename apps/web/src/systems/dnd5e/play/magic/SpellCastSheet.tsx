import { getSpell } from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import { Sheet } from '../../../../core/ui/layers/Sheet'
import type { PlayTabProps, SpellCastTarget } from '../usePlayView'
import { canOpenCast } from './castOptions'
import { SpellCastBody } from './SpellCastBody'

/**
 * A folha de conjurar uma magia do grimório, aberta pelo "Conjurar" da aba Magia e das magias de ação
 * bônus e de reação da aba Ações (pelo `openCast`: a casca a monta). É o embrulho fino do corpo
 * (`SpellCastBody`), com o título da magia: conjurada, ela fecha, e o foco volta ao "Conjurar" de
 * onde abriu.
 */
export function SpellCastSheet({ view, target, onClose }: { view: PlayTabProps; target: SpellCastTarget; onClose: () => void }) {
  const spell = getSpell(target.spellId)
  if (!spell || !canOpenCast(view, target)) return null
  return (
    <Sheet title={spell.name} onClose={onClose}>
      <SpellCastBody view={view} target={target} onDone={onClose} />
    </Sheet>
  )
}
