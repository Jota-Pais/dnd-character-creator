import { ELEMENT_NAMES } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import type { SheetResistances } from '../usePrintableSheetView'

/** O efeito do Inabalável que a linha da resistência paranormal repete. */
const UNSHAKEABLE =
  'Quando for alvo de um efeito paranormal que permite reduzir o dano à metade com um teste de Vontade, não sofre dano algum se passar.'

/**
 * As resistências, cada uma com a fonte: as do equipamento e das maldições, as da trilha que dependem
 * da situação, as dos poderes paranormais e os bônus nos testes de resistência. Inabalável e Eu Já
 * Sabia, juntos, somam no dano mental, e o paranormal fica só com o Inabalável. Só aparece com alguma.
 */
export function ResistancesSection({ resistances }: { resistances: SheetResistances }) {
  const r = resistances
  if (!r.any) return null
  return (
    <PrintSection title="Resistências">
      <div className="space-y-1">
        {r.equipment.map((e, i) => (
          <PrintEntry key={`equipment-${i}`} term={`Resistência a dano ${e.label}: ${e.value}`}>{`(${e.source}).`}</PrintEntry>
        ))}
        {r.curses.map((e, i) => (
          <PrintEntry key={`curse-${i}`} term={`Resistência a dano ${e.label}: ${e.value}`}>{`(${e.source}).`}</PrintEntry>
        ))}
        {r.conditional.map((e, i) => (
          <PrintEntry key={`conditional-${i}`} term={`Resistência a dano ${e.value}`}>{`(${e.name}, ${e.condition}).`}</PrintEntry>
        ))}
        {r.resistanceTests > 0 && <PrintEntry term={`Testes de resistência: +${r.resistanceTests}`}>(Precognição).</PrintEntry>}
        {r.elements.map(([element, value]) => (
          <PrintEntry key={element} term={`Resistência a dano de ${ELEMENT_NAMES[element]}: ${value}`}>
            {`(Resistir a Elemento${value > 10 ? ' — Afinidade' : ''}).`}
          </PrintEntry>
        ))}
        {r.paranormalTest > 0 && <PrintEntry term={`Teste de resistência paranormal: +${r.paranormalTest}`}>(Mente Sã).</PrintEntry>}
        {r.mentalParanormal > 0 && r.originMental > 0 ? (
          <>
            <PrintEntry term={`Resistência a dano mental: ${r.mentalParanormal + r.originMental}`}>(Inabalável, Eu Já Sabia).</PrintEntry>
            <PrintEntry term={`Resistência a dano paranormal: ${r.mentalParanormal}`}>{`(Inabalável). ${UNSHAKEABLE}`}</PrintEntry>
          </>
        ) : (
          <>
            {r.mentalParanormal > 0 && (
              <PrintEntry term={`Resistência a dano mental/paranormal: ${r.mentalParanormal}`}>{`(Inabalável). ${UNSHAKEABLE}`}</PrintEntry>
            )}
            {r.originMental > 0 && <PrintEntry term={`Resistência a dano mental: ${r.originMental}`}>(Eu Já Sabia).</PrintEntry>}
          </>
        )}
      </div>
    </PrintSection>
  )
}
