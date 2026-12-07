import { useLayoutEffect, useRef } from 'react'
import { CardButton } from '../../../../core/ui/actions/CardButton'
import type { RestPanel } from '../../stores/playStore'
import { LongRestBody } from './LongRestBody'
import { ShortRestBody } from './ShortRestBody'
import type { PlayTabProps } from '../usePlayView'

/** Um dos dois descansos (pág. 188). */
export type RestKind = Exclude<RestPanel, 'choose'>

/**
 * Os dois descansos, como o livro os resume (pág. 188, linhas 16786-16831). O longo devolve metade
 * dos Dados de Vida com o mínimo de 1 do inglês (decisão de 2026-10-24, `regras-descanso.md`). O que
 * mais volta depende da ficha: cada passo diz o desta.
 */
const REST_CHOICES: readonly { id: RestKind; name: string; line: string }[] = [
  { id: 'short', name: 'Descanso curto', line: 'Pelo menos 1 hora. Gaste Dados de Vida para recuperar PV.' },
  { id: 'long', name: 'Descanso longo', line: 'Pelo menos 8 horas. PV cheios e metade dos Dados de Vida de volta (no mínimo 1).' },
]

/**
 * O primeiro passo da folha: a escolha entre os dois descansos, um cartão cada, que abre o passo do
 * escolhido. Voltando de um deles (o "←" sumiu com o passo), o foco volta ao cartão dele.
 */
function RestChoice({ returnTo, onChoose }: { returnTo: RestKind | null; onChoose: (rest: RestKind) => void }) {
  const cards = useRef(new Map<RestKind, HTMLButtonElement | null>())
  useLayoutEffect(() => {
    if (returnTo) cards.current.get(returnTo)?.focus()
  }, [returnTo])
  return (
    <ul className="grid gap-2">
      {REST_CHOICES.map(choice => (
        <li key={choice.id}>
          <CardButton
            ref={el => {
              cards.current.set(choice.id, el)
            }}
            name={choice.name}
            line={choice.line}
            onClick={() => onChoose(choice.id)}
          />
        </li>
      ))}
    </ul>
  )
}

/**
 * O corpo da folha do descanso, no passo aberto: a escolha, o descanso curto (com o rascunho dos
 * Dados de Vida) ou o longo (com a prévia). `returnTo` é o descanso de onde se voltou à escolha.
 */
export function RestBody({ view, panel, returnTo, onChoose, onClose }: {
  view: PlayTabProps
  panel: RestPanel
  returnTo: RestKind | null
  onChoose: (rest: RestKind) => void
  onClose: () => void
}) {
  if (panel === 'short') return <ShortRestBody view={view} onClose={onClose} />
  if (panel === 'long') return <LongRestBody view={view} onClose={onClose} />
  return <RestChoice returnTo={returnTo} onChoose={onChoose} />
}
