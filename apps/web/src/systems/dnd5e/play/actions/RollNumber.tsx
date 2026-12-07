import type { RollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { formatSigned } from '../../../../core/utils/formatSigned'
import { RollMarks } from '../lines/RollMarks'

/** A jogada tem marca ao lado do número: o dado a mais, o modo ou a falha automática. */
function hasRollMarks(entry: RollGuideEntry): boolean {
  return (entry.extraDice?.length ?? 0) > 0 || entry.mode !== 'normal' || entry.autoFail.length > 0
}

/**
 * O número da jogada com as marcas ao lado ("+5 desvantagem", "+3 +1d4"): o mesmo nas linhas de
 * ataque, nos Favoritos e nos atalhos das ações (Esconder → Furtividade). O espaço só vem com a
 * marca, para o nome do botão não ganhar espaço duplo.
 */
export function RollNumber({ entry }: { entry: RollGuideEntry }) {
  return (
    <>
      {formatSigned(entry.modifier)}
      {hasRollMarks(entry) && (
        <>
          {' '}
          <RollMarks entry={entry} />
        </>
      )}
    </>
  )
}
