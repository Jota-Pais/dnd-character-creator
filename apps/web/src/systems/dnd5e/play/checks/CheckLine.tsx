import type { ReactNode } from 'react'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { formatGuideFormula, type RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Badge } from '../../../../core/ui/content/Badge'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { FavoriteStar } from '../lines/FavoriteStar'
import { RollMarks } from '../lines/RollMarks'
import { describeRollReasons } from '../lines/rollReasons'

/**
 * Uma jogada de d20 da aba Testes (o TR, a perícia), na linha do Grimório: o nome com o selo da
 * proficiência, a fórmula com as marcas do modo e do dado a mais, a sublinha com quem mudou o modo
 * e a estrela dos Favoritos. O toque abre a receita.
 *
 * O nome do botão é o nome e a fórmula da jogada ("Atletismo proficiente 1d20 + 5"); o modo vem na
 * descrição, pela sublinha ("Desvantagem: Envenenado"). As marcas à vista ficam fora do nome: o selo
 * do modo repetiria a sublinha, e o "+1d4" já está na fórmula.
 */
export function CheckLine({ entry, name, badge, onOpen }: {
  entry: RollGuideEntry
  /** O que a linha mostra antes do selo: o nome da perícia, com o atributo; o do atributo, no TR. */
  name: ReactNode
  /** "proficiente", "especialização" ou "meia proficiência"; nada, sem proficiência. */
  badge: string | null
  onOpen: (entry: RollGuideEntry) => void
}) {
  return (
    <RollLine
      name={
        <>
          {name}
          {badge && <> <Badge>{badge}</Badge></>}
        </>
      }
      formula={
        <>
          <span aria-hidden="true" className="inline-flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5">
            {formatGuideFormula(entry.dice, entry.modifier)}
            <RollMarks entry={entry} />
          </span>
          <span className="sr-only">{entry.formula}</span>
        </>
      }
      sub={describeRollReasons(entry)}
      onOpen={() => onOpen(entry)}
      end={<FavoriteStar id={rollFavoriteId(entry.id)} name={entry.label} />}
    />
  )
}
