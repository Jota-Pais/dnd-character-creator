import { useRef } from 'react'
import { Plus } from 'lucide-react'
import { flushSync } from 'react-dom'
import { endConcentration, getHitDiceAvailable, getPlayEffects, getPlayToggles, setInspiration } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getConditionalAcBonuses, isConditionSuspended } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Chip } from '../../../../core/ui/actions/Chip'
import { armorClassSource, type NumberSource } from '../recipe/numberSources'
import { ACTIVE_EFFECTS_SECTION_ID } from '../status/ActiveEffectsSection'
import { CONCENTRATION_SECTION_ID, CONDITIONS_SECTION_ID, EXHAUSTION_SECTION_ID } from '../status/StatusTab'
import type { PlayView } from '../usePlayView'
import { describeHitDiceAvailable, formatHitDiceAvailable } from './hpVitals'

/**
 * A faixa de chips do topo do jogo, numa linha que rola de lado (com várias condições, o topo não
 * come a tela): a inspiração, que liga e desliga; a concentração, com o "encerrar"; um chip por
 * efeito ligado, pela exaustão e por condição, que levam à seção deles na aba Estado; o "+ condição",
 * que abre as condições numa folha (pôr uma condição sem sair da aba: dois toques); e o Descanso, com
 * os Dados de Vida, que abre a folha dos descansos. No topo encolhido, a CA entra primeiro, porque os
 * números somem.
 */
export function VitalChips({ view, compact, onOpenSource, onOpenRests, onOpenConditions, onOpenSection }: {
  view: PlayView
  compact: boolean
  onOpenSource: (source: NumberSource) => void
  /** Abre a folha dos descansos curto e longo. */
  onOpenRests: () => void
  /** Abre as condições numa folha. */
  onOpenConditions: () => void
  /** Leva a uma seção da aba Estado, com o foco no título dela. */
  onOpenSection: (sectionId: string) => void
}) {
  const { draft, state, sheet, armorClass, baseArmorClass, run } = view
  const effects = getPlayEffects(state, sheet)
  const toggles = getPlayToggles(state, sheet)
  const hitDice = getHitDiceAvailable(state, sheet)
  const inspirationRef = useRef<HTMLButtonElement>(null)
  const concentration = state.concentration?.label
  const changedAc = armorClass.value !== baseArmorClass.value

  // O "encerrar" some com a concentração: síncrono (flushSync), o foco vai à inspiração, a vizinha
  // que fica na mesma faixa.
  function endConcentrationHere() {
    const result = flushSync(() => run((st, sh) => endConcentration(st, sh)))
    if (result && !result.state.concentration) inspirationRef.current?.focus()
  }

  return (
    <div className="-mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none]" data-testid="vitals-chips">
      {compact && (
        <Chip
          onClick={() => onOpenSource(armorClassSource(armorClass, getConditionalAcBonuses(draft)))}
          label={`Classe de Armadura ${armorClass.value}${changedAc ? `, era ${baseArmorClass.value}` : ''}: de onde vem`}
        >
          CA {armorClass.value}
        </Chip>
      )}
      <Chip ref={inspirationRef} pressed={state.inspiration} onClick={() => run(st => setInspiration(st, !st.inspiration))}>
        Inspiração
      </Chip>
      {concentration && (
        <Chip
          tone="info"
          onClick={() => onOpenSection(CONCENTRATION_SECTION_ID)}
          label={`Concentrado em ${concentration}: ver a concentração`}
          action={{ label: 'encerrar', ariaLabel: `Encerrar a concentração em ${concentration}`, onClick: endConcentrationHere }}
        >
          Concentrado: {concentration}
        </Chip>
      )}
      {/* Um chip por efeito ligado (em fúria): o toque leva à seção onde ele se encerra. */}
      {toggles.map(t => (
        <Chip
          key={t.id}
          tone={t.blockedBy ? 'muted' : 'accent'}
          onClick={() => onOpenSection(ACTIVE_EFFECTS_SECTION_ID)}
          label={`${t.label}${t.option ? ` (${t.option.label})` : ''}${t.blockedBy ? ', sem os benefícios' : ''}: ver os efeitos ativos`}
          data-testid={`vitals-toggle-${t.id}`}
        >
          {t.label}
          {t.option && ` · ${t.option.label}`}
          {t.blockedBy && ' (sem benefícios)'}
        </Chip>
      ))}
      {state.exhaustionLevel > 0 && (
        <Chip tone="warning" onClick={() => onOpenSection(EXHAUSTION_SECTION_ID)} label={`Exaustão ${state.exhaustionLevel}: ver a exaustão`}>
          Exaustão {state.exhaustionLevel}
        </Chip>
      )}
      {effects.conditions.map(c => {
        const note = state.conditionNotes?.[c.id]
        const suspended = isConditionSuspended(c)
        return (
          <Chip
            key={c.id}
            tone={suspended ? 'muted' : 'warning'}
            onClick={() => onOpenSection(CONDITIONS_SECTION_ID)}
            label={`${c.name}${suspended ? ' (suspensa)' : ''}${note ? `, ${note}` : ''}: ver as condições`}
          >
            {c.name}
            {suspended && ' (suspensa)'}
            {note && ` · ${note}`}
          </Chip>
        )
      })}
      <Chip icon={<Plus size={16} strokeWidth={1.75} aria-hidden />} onClick={onOpenConditions} label="Pôr uma condição">
        condição
      </Chip>
      <Chip
        onClick={onOpenRests}
        label={`Descanso. Dados de Vida disponíveis: ${describeHitDiceAvailable(hitDice) || 'nenhum'}. Abre os descansos curto e longo`}
      >
        Descanso
        {formatHitDiceAvailable(hitDice).map((text, i) => (
          <span key={hitDice[i].die} data-testid={`vitals-hit-dice-d${hitDice[i].die}`}> · {text}</span>
        ))}
      </Chip>
    </div>
  )
}
