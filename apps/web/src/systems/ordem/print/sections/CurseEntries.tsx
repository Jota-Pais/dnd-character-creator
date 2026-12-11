import { getRitualCost } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { formatCurseChoiceDetail, formatCurseElement, formatUnitCursePrice, getCurse } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { getInstanceLabel } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { resolveDtInText } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { PrintEntry, PrintNote } from '../../../../core/ui/print/PrintBlocks'
import { PrintFeature } from '../../../../core/ui/print/PrintEntries'
import { PrintBlank } from '../../../../core/ui/print/PrintNumbers'
import type { PrintableSheetView } from '../usePrintableSheetView'

/**
 * As maldições do equipamento, junto das habilidades (sem seção própria): cada maldição com o item e
 * o elemento, a arma Ritualística com o ritual armazenado (ou a linha para o lápis) e o preço de
 * cada item (p. 145), que se acumula maldição a maldição.
 */
export function CurseEntries({ view }: { view: PrintableSheetView }) {
  const { draft, equipmentUnits } = view
  const cursesOf = (uid: string) => draft.equipmentCurses[uid] ?? []
  const cursed = equipmentUnits.filter(({ uid }) => cursesOf(uid).length > 0)
  if (cursed.length === 0) return null
  const ritualistic = cursed.filter(({ uid }) => cursesOf(uid).includes('ritualistica'))

  return (
    <>
      {cursed.flatMap(({ uid }) =>
        cursesOf(uid).map(curseId => {
          const curse = getCurse(curseId)
          if (!curse) return null
          const detail = formatCurseChoiceDetail(curse, uid, draft.equipmentCurseChoices)
          const element = formatCurseElement(curse, uid, draft.equipmentCurseChoices)
          return (
            <PrintFeature key={`${uid}-${curseId}`} name={`${curse.name} — ${getInstanceLabel(draft, uid)}`} meta={`${element}${detail ? ` — ${detail}` : ''}`}>
              <p>{resolveDtInText(draft, curse.effect)}</p>
            </PrintFeature>
          )
        }),
      )}
      {ritualistic.map(({ uid }) => {
        const storedId = draft.equipmentCurseChoices[`${uid}:ritualistica`]
        const stored = storedId ? getRitualById(storedId) : undefined
        return (
          <PrintFeature key={`ritualistic-${uid}`} name={`Arma Ritualística — ${getInstanceLabel(draft, uid)}`}>
            <p>
              {stored ? (
                <>
                  Ritual armazenado: <strong className="font-semibold">{stored.name}</strong> ({stored.circle}º Círculo — custo{' '}
                  {getRitualCost(draft, stored).cost} PE; descrição na seção Rituais).{' '}
                </>
              ) : (
                <>
                  Ritual armazenado (a lápis): <PrintBlank size="long" />.{' '}
                </>
              )}
              Ao acertar um ataque com a arma, descarregue o ritual armazenado como ação livre — o alvo (ou o centro da área) é o ser
              atingido. Para armazenar outro, conjure-o na arma pagando os PE normais.
            </p>
          </PrintFeature>
        )
      })}
      {cursed.map(({ uid }) => {
        const price = formatUnitCursePrice(draft, uid)
        return price ? <PrintEntry key={`price-${uid}`} term={`Preço da maldição — ${getInstanceLabel(draft, uid)}:`}>{`${price}.`}</PrintEntry> : null
      })}
      <PrintNote>
        Bônus de maldições iguais em itens diferentes não se acumulam. Os bônus fixos (Defesa, atributos, PV/PE) já estão somados na ficha.
        O preço, ao contrário, é cumulativo: conta cada maldição.
      </PrintNote>
    </>
  )
}
