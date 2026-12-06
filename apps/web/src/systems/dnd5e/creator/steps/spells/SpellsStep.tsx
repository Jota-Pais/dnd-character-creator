import { useState } from 'react'
import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useCharacterStore } from '../../../stores/characterStore'
import type { ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { StepBodyProps } from '../types'
import { useApplySpellPatch } from './applyPatch'
import { SpellChoice } from './SpellChoice'
import type { SpellFact, SpellGroup, SpellSource } from './spellGroups'
import { SpellSheet } from './SpellSheet'
import { useSpellsStepView } from './useSpellsStepView'

const INTRO = (
  <StepIntro
    title="Escolha as magias"
    lead="Os truques e as magias de cada fonte: a classe, a raça e os talentos. O texto de cada magia abre no botão ao lado dela."
  />
)

interface SourceProps {
  source: SpellSource
  /** A chave do grupo que é o primeiro item que falta, ou null. */
  target: string | null
  onToggle: (group: SpellGroup, value: string) => void
  onRead: (spellId: string) => void
}

/** O valor do que vem pronto: a linha, ou uma linha por magia (as inatas da raça). */
function factValue(value: SpellFact['value']) {
  if (typeof value === 'string') return value
  if (value.length === 1) return value[0]
  return (
    <ul className="grid gap-1">
      {value.map(line => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

/** Uma fonte numa seção: o que vem pronto, em texto, os avisos e as escolhas. */
function SpellSourceSection({ source, target, onToggle, onRead }: SourceProps) {
  return (
    <StepSection title={source.title}>
      {source.facts.length > 0 && <GainList items={source.facts.map(fact => ({ label: fact.label, value: factValue(fact.value) }))} />}
      {source.classNotes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
      {source.warnings.map(warning => (
        <Callout key={warning.text} title={warning.title} text={warning.text} />
      ))}
      <div className="grid gap-1">
        {source.groups.map(group => (
          <SpellChoice key={group.key} group={group} pendingTarget={target === group.key} onToggle={value => onToggle(group, value)} onRead={onRead} />
        ))}
      </div>
    </StepSection>
  )
}

/**
 * A etapa Magias (o protótipo, sMagias; fluxos F2, passo 8): cada fonte de magia numa seção, com o
 * que vem pronto em texto e cada escolha numa seção que abre e fecha, com o estado e o limite. O texto
 * de cada magia fica a um toque, numa folha, sem sair da etapa. Toda escolha continua no campo da
 * fonte dela no draft.
 *
 * O foco: ao abrir, a etapa não o toma. O toque numa opção a marca no lugar; a seção que se completa
 * fecha e leva o foco ao botão dela (`CollapsibleChoice`). A troca que apaga escolhas pergunta antes.
 */
export function SpellsStep({ help, pending }: StepBodyProps) {
  const view = useSpellsStepView(help)
  const goToStep = useCharacterStore(state => state.goToStep)
  const apply = useApplySpellPatch()
  const [reading, setReading] = useState<string | null>(null)
  const [asked, setAsked] = useState<{ question: ChangeQuestion; apply: () => void } | null>(null)
  const target = pending.length > 0 ? view.firstPending : null

  function toggle(group: SpellGroup, value: string) {
    const option = group.options.find(item => item.value === value)
    // O rádio marcado continua marcado: a troca é tocar em outro.
    if (!option || (group.kind === 'radio' && option.checked)) return
    const next = toggleChoice(group.chosen, value, group.limit, group.swaps)
    if (!next) return
    const save = () => apply(group.patch(next))
    const question = group.ask?.(value) ?? null
    if (question) setAsked({ question, apply: save })
    else save()
  }

  return (
    <div className="grid gap-6">
      {INTRO}
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      {view.noClass && (
        <Callout title="Falta escolher a classe." text="É ela que diz se você conjura e de que lista vêm as magias.">
          <div>
            <Button onClick={() => goToStep('class')}>Ir para Classe</Button>
          </div>
        </Callout>
      )}
      {view.slots.length > 0 && (
        <StepSection title="Espaços de magia">
          <GainList items={view.slots} />
        </StepSection>
      )}
      {view.sources.map(source => (
        <SpellSourceSection key={source.key} source={source} target={target} onToggle={toggle} onRead={setReading} />
      ))}
      {view.sources.length === 0 && !view.noClass && (
        <p className="text-small text-ink-muted">Nada a escolher: a classe, a raça e os talentos desta ficha não dão magias.</p>
      )}
      {reading && <SpellSheet spellId={reading} onClose={() => setReading(null)} />}
      {asked && (
        <Dialog
          {...asked.question}
          onConfirm={() => {
            asked.apply()
            setAsked(null)
          }}
          onCancel={() => setAsked(null)}
        />
      )}
    </div>
  )
}
