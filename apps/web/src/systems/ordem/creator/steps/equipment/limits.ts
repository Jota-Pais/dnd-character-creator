import { countLabel, joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemPatenteId } from '@rpg/rules/systems/ordem/types/patente'
import { getCursesBlockedByPatente } from '@rpg/rules/systems/ordem/utils/curseUtils'
import {
  CATEGORY_ROMAN,
  getCategorySlotAllocation,
  getEffectiveCategoryCounts,
  getInstanceLabel,
  getLoadState,
  OVERLOAD_DEFENSE_PENALTY,
  OVERLOAD_SKILL_PENALTY,
  OVERLOAD_SPEED_PENALTY_METERS,
} from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getPatente, PATENTES } from '@rpg/rules/systems/ordem/utils/patenteUtils'
import type { MeterBand } from '../../../../../core/ui/content/Meter'
import { describeSlotOverflow } from './equipmentFit'
import { spacesLabel } from './equipmentText'

/** Uma categoria da Tabela 3.1: as vagas da patente, as em uso e as livres. */
export interface PatenteRow {
  category: number
  name: string
  text: string
}

export interface LoadView {
  spaces: number
  capacity: number
  max: number
  band: MeterBand
  /** O valor por extenso, para a barra e para o leitor de tela ("6 de 10 espaços"). */
  text: string
  overloaded: boolean
  impossible: boolean
  /** A consequência da carga: a sobrecarga (p. 53) ou o dobro, que trava a etapa. */
  warning: string | null
}

export interface PatenteView {
  patente: OrdemPatenteId
  options: { value: OrdemPatenteId; name: string; checked: boolean }[]
  rows: PatenteRow[]
  /** O que passa das vagas (a pendência da patente, por extenso). */
  overflow: string | null
  /** Os itens amaldiçoados que a patente não libera (p. 144). */
  cursesBlocked: string | null
  load: LoadView
}

/** O que a categoria tem: "2 de 3 em uso, 1 livre", ou "sem vaga". */
function describeRow(used: number, limit: number, spillIn: number): string {
  if (limit === 0) return 'sem vaga'
  const free = limit - used
  const parts = [`${used} de ${limit} em uso`]
  if (free > 0) parts.push(countLabel(free, 'livre', 'livres'))
  const borrowed = spillIn > 0 ? ` (${countLabel(spillIn, 'com item de categoria menor', 'com itens de categoria menor')})` : ''
  return `${parts.join(', ')}${borrowed}`
}

function describeLoad(draft: OrdemCharacterDraft): LoadView {
  const load = getLoadState(draft)
  const band: MeterBand = load.impossible ? 'low' : load.overloaded ? 'mid' : 'ok'
  let warning: string | null = null
  if (load.impossible) {
    warning = `A carga não pode passar do dobro do seu limite, ${spacesLabel(load.max)} (p. 53): tire itens para concluir a etapa.`
  } else if (load.overloaded) {
    warning =
      `−${OVERLOAD_DEFENSE_PENALTY} em Defesa, −${OVERLOAD_SKILL_PENALTY} nos testes de perícia afetados por carga ` +
      `e −${OVERLOAD_SPEED_PENALTY_METERS} m de deslocamento. A carga não pode passar do dobro do limite, ${spacesLabel(load.max)} (p. 53).`
  }
  return {
    spaces: load.spaces,
    capacity: load.capacity,
    max: load.max,
    band,
    text: `${load.spaces} de ${spacesLabel(load.capacity)}`,
    overloaded: load.overloaded,
    impossible: load.impossible,
    warning,
  }
}

/**
 * A patente e o que ela libera (Tabela 3.1, p. 52): as vagas de cada categoria, com as em uso pela
 * categoria efetiva de cada item (o item menor ocupa vaga maior quando a dele acaba), e a carga.
 */
export function getPatenteView(draft: OrdemCharacterDraft): PatenteView {
  const patente = getPatente(draft.patente)
  const rows = getCategorySlotAllocation(draft, patente).map(slot => ({
    category: slot.category,
    name: `Categoria ${CATEGORY_ROMAN[slot.category]}`,
    text: describeRow(slot.usedSlots, slot.limit, slot.spillIn),
  }))
  const blocked = getCursesBlockedByPatente(draft)
  const overflow = describeSlotOverflow(getEffectiveCategoryCounts(draft), patente)
  return {
    patente: patente.id,
    options: PATENTES.map(option => ({ value: option.id, name: option.name, checked: option.id === patente.id })),
    rows,
    overflow: overflow && `${overflow} Tire itens ou suba a patente.`,
    cursesBlocked:
      blocked.length > 0
        ? `Item amaldiçoado só vai a Agente Especial ou acima (p. 144): tire as maldições de ${joinPt(blocked.map(uid => getInstanceLabel(draft, uid)))} ou suba a patente.`
        : null,
    load: describeLoad(draft),
  }
}
