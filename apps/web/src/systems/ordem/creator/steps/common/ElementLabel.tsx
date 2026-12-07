import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { ELEMENT_ICONS } from '../../../presentation/elements'

/**
 * Um elemento do Outro Lado, como as etapas do Ordem o mostram: o ícone e o nome, na cor do texto em
 * volta. O ícone é enfeite (`aria-hidden`): quem lê a tela ouve o nome.
 */
export function ElementLabel({ element }: { element: OrdemElement }) {
  const Icon = ELEMENT_ICONS[element]
  return (
    <span className="inline-flex items-center gap-1">
      <Icon size={16} strokeWidth={1.75} aria-hidden className="shrink-0" />
      {ELEMENT_NAMES[element]}
    </span>
  )
}
