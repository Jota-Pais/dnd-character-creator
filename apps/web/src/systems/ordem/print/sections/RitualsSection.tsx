import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement, OrdemRitual } from '@rpg/rules/systems/ordem/types/ritual'
import { getEffectivePeLimit, getGrantedRituals, getRitualCost, hasClassPower } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getRitualDt, getRitualPeLimit } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getPeLimit } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import {
  formatRitualElementLabel, getGrantedRitualElement, getRitualById, getRitualSlotsCount, getSlotRitualElement,
} from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import type { PrintableSheetView } from '../usePrintableSheetView'

/** Um ritual que o agente conhece: o do espaço do Ocultista ou o concedido (a trilha, o Aprender Ritual), com a fonte. */
interface KnownRitual {
  key: string
  ritual: OrdemRitual
  element?: OrdemElement
  source?: string
}

/**
 * Os rituais do agente: os dos espaços que o NEX abriu (só o Ocultista os tem), cada um no elemento
 * do seu espaço, e os concedidos, que não contam no limite e qualquer classe pode ter. O índice do
 * espaço fica: o ritual de vários elementos (Amaldiçoar Arma) ocupa um espaço por elemento.
 */
function getKnownRituals(draft: OrdemCharacterDraft): KnownRitual[] {
  const slots = draft.class === 'occultist' ? getRitualSlotsCount(draft.nex) : 0
  const chosen = draft.ritualChoices.slice(0, slots).flatMap((id, slot) => {
    const ritual = id ? getRitualById(id) : undefined
    return ritual ? [{ key: `${ritual.id}-${slot}`, ritual, element: getSlotRitualElement(ritual, slot, draft.ritualElementChoices) }] : []
  })
  const granted = getGrantedRituals(draft).map(({ ritual, source, element }, i) => ({
    key: `granted-${ritual.id}-${i}`,
    ritual,
    element: element ?? getGrantedRitualElement(ritual, draft.ritualElementChoices),
    source,
  }))
  return [...chosen, ...granted]
}

/** Um ritual: o nome (com a estrela do predileto), o elemento, o círculo, o custo e a DT com o porquê, e o texto. */
function RitualEntry({ draft, known }: { draft: OrdemCharacterDraft; known: KnownRitual }) {
  const { ritual, element, source } = known
  const { cost, notes } = getRitualCost(draft, ritual, element)
  const { dt, notes: dtNotes } = getRitualDt(draft, ritual, element)
  const costNotes = notes.length > 0 ? ` (${notes.join(', ')})` : ''
  const dtReasons = dtNotes.length > 0 ? ` (${dtNotes.join(', ')})` : ''
  const resistance = ritual.resistance ? `, ${ritual.resistance}` : ''
  return (
    <div>
      {/* O cabeçalho não fica sozinho no pé da folha, longe do texto. */}
      <div className="break-after-avoid">
        <PrintEntry
          term={`${ritual.name}${draft.favoriteRitual === ritual.id ? ' ★' : ''}`}
          meta={`(${formatRitualElementLabel(ritual, element)}, ${ritual.circle}º Círculo — custo ${cost} PE${costNotes}, DT ${dt}${dtReasons}) — ${ritual.execution}, ${ritual.range}, ${ritual.target}, ${ritual.duration}${resistance}`}
        />
      </div>
      <p className="text-sheet-body text-print-ink">
        {ritual.description}
        {source && <em> (concedido pela {source})</em>}
      </p>
    </div>
  )
}

/**
 * Os rituais, com a DT base no título: 10 + limite de PE por rodada + Presença (exemplo do livro, p.
 * 121). A DT usa os degraus do NEX, não o limite que os poderes de origem mudam: a Dedicação aumenta o
 * gasto por turno, não a dificuldade dos rituais. Quando o limite para conjurar muda (Presença
 * Poderosa), ele vem ao lado. Só aparece com algum ritual.
 */
export function RitualsSection({ view }: { view: PrintableSheetView }) {
  const { draft, attributes } = view
  const rituals = getKnownRituals(draft)
  if (rituals.length === 0) return null
  const baseDt = 10 + getPeLimit(draft.nex) + attributes.presence
  const ritualPeLimit = getRitualPeLimit(draft)
  const aside = ritualPeLimit !== getEffectivePeLimit(draft) ? `DT Base: ${baseDt} · Limite PE p/ Ritual: ${ritualPeLimit}` : `DT Base: ${baseDt}`
  return (
    <PrintSection title="Rituais" aside={aside} flow>
      <div className="space-y-1.5">
        {hasClassPower(draft, 'potent-ritual') && (
          <PrintEntry term="Ritual Potente:">
            {`some +${attributes.intellect} (Intelecto) nas rolagens de dano ou nos efeitos de cura dos seus rituais.`}
          </PrintEntry>
        )}
        {rituals.map(known => (
          <RitualEntry key={known.key} draft={draft} known={known} />
        ))}
      </div>
    </PrintSection>
  )
}
