import { Fragment } from 'react'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { ElementLabel } from '../../common/ElementLabel'
import { describeCircle } from './ritualText'

/** Os elementos do ritual, cada um com o ícone e o nome ("Conhecimento/Energia/Morte/Sangue"). */
export function RitualElements({ elements }: { elements: readonly OrdemElement[] }) {
  return (
    <>
      {elements.map((element, index) => (
        <Fragment key={element}>
          {index > 0 && '/'}
          <ElementLabel element={element} />
        </Fragment>
      ))}
    </>
  )
}

/**
 * A linha do ritual: o círculo, o elemento e o custo em PE ("1º círculo · Sangue · 1 PE"), como a
 * linha em texto que a busca procura (`describeRitualLine`), com o ícone de cada elemento.
 */
export function RitualLine({ circle, elements, cost }: { circle: number; elements: readonly OrdemElement[]; cost: string | null }) {
  return (
    <>
      {describeCircle(circle)} · <RitualElements elements={elements} />
      {cost && ` · ${cost}`}
    </>
  )
}
