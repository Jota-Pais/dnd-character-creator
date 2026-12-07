import { useState } from 'react'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'
import { ELEMENT_NAMES, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { LinkButton } from '../../../../../core/ui/actions/LinkButton'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { describeChoiceChange, type ChangeQuestion } from '../../../../../core/ui/creator/changeQuestion'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { Dialog } from '../../../../../core/ui/layers/Dialog'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { FavoriteRitual, GrantedRituals } from './GrantedRituals'
import { RitualChoice, type ReadRitual } from './RitualChoice'
import { RitualSheet } from './RitualSheet'
import { chooseElement, chooseFavorite, chooseRitual, useApplyRitualPatch } from './ritualPatch'
import type { RitualSlotView } from './ritualSlots'
import { useRitualsStepView } from './useRitualsStepView'

/**
 * A etapa Rituais (DESIGN.md, Etapa do criador; o modelo é a etapa Magias do D&D): uma seção por
 * fonte, cada espaço numa escolha que abre e fecha, com a lista longa na busca e o "Ler" que abre o
 * texto sem marcar. Os rituais do Ocultista, os da trilha (texto, com o elemento do Amaldiçoar Arma),
 * o do Aprender Ritual, os espaços bônus do Graduado e o Ritual Predileto.
 *
 * Trocar o ritual de um espaço que já tem elemento pergunta antes: o elemento sai com ele.
 */
export function RitualsStep({ help, pending }: StepBodyProps) {
  const view = useRitualsStepView(help)
  const goToStep = useOrdemStore(state => state.goToStep)
  const apply = useApplyRitualPatch()
  const [reading, setReading] = useState<{ ritualId: string; element: OrdemElement | null } | null>(null)
  const [asked, setAsked] = useState<{ question: ChangeQuestion; apply: () => void } | null>(null)
  // O espaço em que o toque marcou o Amaldiçoar Arma: a escolha do elemento entra nele com o foco.
  const [focusElementOf, setFocusElementOf] = useState<string | null>(null)
  const target = pending.length > 0 ? view.firstPending : null
  const draft = () => useOrdemStore.getState().draft

  const read: ReadRitual = (ritualId, element) => setReading({ ritualId, element })

  function pick(slot: RitualSlotView, ritualId: string) {
    const ritual = getRitualById(ritualId)
    if (!ritual || slot.chosen?.ritualId === ritualId) return
    const run = () => {
      if (ritual.elements.length > 1) setFocusElementOf(slot.key)
      apply(chooseRitual(draft(), slot.target, ritualId))
    }
    const chosen = slot.chosen
    if (chosen?.element) {
      setAsked({ question: describeChoiceChange(chosen.name, ritual.name, [`o elemento ${ELEMENT_NAMES[chosen.element]}`]), apply: run })
    } else run()
  }

  function pickElement(slot: RitualSlotView, element: OrdemElement) {
    if (slot.chosen?.element === element) return
    apply(chooseElement(draft(), slot.target, element))
  }

  const slotProps = (slot: RitualSlotView) => ({
    slot,
    pendingTarget: slot.key === target,
    onPick: pick,
    onElement: pickElement,
    onRead: read,
    focusElement: focusElementOf === slot.key,
  })

  return (
    <div className="grid gap-6">
      <StepIntro title={view.title} lead={view.lead} />
      {view.help && (
        <Callout tone="help" title="Ajuda ligada.">
          <ul className="grid gap-1 text-small">
            {view.help.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Callout>
      )}
      {view.occultist && (
        <StepSection title={view.occultist.title}>
          <p className="text-small text-ink-muted">{view.occultist.text}</p>
          <div className="grid gap-1">
            {view.occultist.slots.map(slot => (
              <RitualChoice key={slot.key} {...slotProps(slot)} />
            ))}
          </div>
        </StepSection>
      )}
      {view.grants && (
        <GrantedRituals
          grants={view.grants}
          onRead={read}
          onElement={(grant, element) => apply(chooseElement(draft(), { kind: 'granted', ritualId: grant.ritual.id }, element))}
        />
      )}
      {view.learn && (
        <StepSection title="Aprender Ritual">
          {view.learn.text && <p className="text-small text-ink-muted">{view.learn.text}</p>}
          {view.learn.notes.map(note => (
            <div key={note} className="grid justify-items-start gap-1">
              <Note>{note}</Note>
              <LinkButton onClick={() => goToStep('paranormal')}>Ir a Poderes paranormais</LinkButton>
            </div>
          ))}
          <div className="grid gap-1">
            {view.learn.slots.map(slot => (
              <RitualChoice key={slot.key} {...slotProps(slot)} />
            ))}
          </div>
        </StepSection>
      )}
      {view.bonus.map(section => (
        <StepSection key={section.title} title={section.title}>
          <p className="text-small text-ink-muted">Esses rituais não contam no seu limite de rituais conhecidos.</p>
          <div className="grid gap-1">
            {section.slots.map(slot => (
              <RitualChoice key={slot.key} {...slotProps(slot)} />
            ))}
          </div>
        </StepSection>
      ))}
      {view.favorite && <FavoriteRitual favorite={view.favorite} onRead={read} onPick={ritualId => apply(chooseFavorite(ritualId))} />}
      {reading && <RitualSheet ritualId={reading.ritualId} element={reading.element} onClose={() => setReading(null)} />}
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
