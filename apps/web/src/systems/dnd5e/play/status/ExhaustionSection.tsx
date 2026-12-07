import { useRef, type KeyboardEvent } from 'react'
import type { PlaySheet, PlayState } from '@rpg/rules/systems/dnd5e/types/playState'
import { describeHpMaxImmunity, setExhaustion } from '@rpg/rules/systems/dnd5e/utils/playState'
import { EXHAUSTION } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Pick } from '../../../../core/ui/choice/Pick'
import { Callout } from '../../../../core/ui/content/Callout'
import type { PlayView } from '../usePlayView'

const LEVELS = [0, 1, 2, 3, 4, 5, 6] as const

/**
 * As setas no grupo (o radiogroup da WAI-ARIA): direita e baixo sobem um nível, esquerda e cima
 * descem, marcando. Sem dar a volta: do 0, uma seta para a esquerda seria a morte.
 */
const KEY_STEP: Partial<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * A exaustão de 0 a 6 (pág. 292), uma escolha só: cada nível inclui os anteriores, e o texto deles
 * acompanha o nível. Os níveis são `Pick`s de rádio com tabindex móvel, mas as setas são daqui, e não
 * do `ChoiceGroup`, que dá a volta e marca pelo clique: aqui cada seta é um passo do desfazer, a tecla
 * segurada não sobe, e o foco vai ao nível que ficou valendo.
 */
export function ExhaustionSection({ state, sheet, run }: { state: PlayState; sheet: PlaySheet; run: PlayView['run'] }) {
  const level = state.exhaustionLevel
  const rows = EXHAUSTION.levels.filter(l => l.level <= level)
  const hpMaxImmunity = describeHpMaxImmunity(state, sheet)
  const radios = useRef<(HTMLButtonElement | null)[]>([])

  const choose = (target: number) => run((st, sh) => setExhaustion(st, sh, target))

  // Recusada a mudança (o aviso diz por quê), o foco fica onde estava. A tecla segurada não sobe: a
  // repetição do sistema levaria do 1 ao 6, a morte, em menos de um segundo.
  function handleKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = KEY_STEP[e.key]
    const from = radios.current.indexOf(e.target as HTMLButtonElement)
    if (!step || from === -1) return
    e.preventDefault()
    if (e.repeat) return
    const target = from + step
    if (target < 0 || target > 6) return
    const result = choose(target)
    if (result) radios.current[result.state.exhaustionLevel]?.focus()
  }

  // Quatro por linha no celular (sete não cabem com o marcador), os sete numa linha do md para cima.
  return (
    <div className="grid gap-3">
      <div role="radiogroup" aria-label="Nível de exaustão" onKeyDown={handleKey} className="grid grid-cols-4 gap-2 md:grid-cols-7">
        {LEVELS.map(n => (
          <Pick
            key={n}
            kind="radio"
            checked={level === n}
            onToggle={() => choose(n)}
            tabIndex={level === n ? 0 : -1}
            buttonRef={el => { radios.current[n] = el }}
          >
            <span className="sr-only">Exaustão</span> {n}
            {n === 6 && <> <span className="sr-only">(morte)</span></>}
          </Pick>
        ))}
      </div>
      {level === 0 ? (
        <p className="text-small text-ink-muted">Sem exaustão.</p>
      ) : (
        <div data-testid="exhaustion-effects">
          <Callout title={`Exaustão ${level}`} items={rows.map(r => `${r.level}: ${r.text}`)} />
        </div>
      )}
      {hpMaxImmunity && <p className="text-small text-success">{hpMaxImmunity}</p>}
      <p className="text-meta text-ink-faint">
        Cada nível inclui os efeitos dos anteriores. O descanso longo tira 1 nível, se você comeu e bebeu.
      </p>
    </div>
  )
}
