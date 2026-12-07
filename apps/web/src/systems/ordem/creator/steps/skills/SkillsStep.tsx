import { toggleChoice } from '@rpg/rules/core/utils/choiceToggle'
import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'
import { GainList } from '../../../../../core/ui/content/GainList'
import { Note } from '../../../../../core/ui/content/Note'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { SkillChoice } from './SkillChoice'
import type { SkillGroup } from './skillGroups'
import { useApplySkillPatch } from './useApplySkillPatch'
import { useSkillsStepView } from './useSkillsStepView'

const INTRO = (
  <StepIntro
    title="Escolha as perícias"
    lead="O que a origem, a classe e o NEX dão: o que você já tem e o que falta escolher."
  />
)

/**
 * A etapa Perícias (o redesenho Grimório, C5): o que vem pronto da origem e da classe, em texto, e
 * cada escolha de perícia, de toda fonte, numa seção que abre e fecha, de quem ela é: as 2 do
 * Amnésico, os grupos e as livres da classe, o Perito, os Graus de Treinamento e o Treinamento em
 * Perícia (decisão do dono de 2026-12-06). Cada escolha continua no campo do draft que já a guardava.
 *
 * O foco: ao abrir, a etapa não o toma. O toque numa pílula a marca no lugar; a seção que se completa
 * fecha e leva o foco ao botão dela (`CollapsibleChoice`). O botão até a origem ou a classe vai pelo
 * `goToStep` do store, como as etapas do D&D: o `onOpenStep` é só da Revisão (o "Voltar à Revisão").
 */
export function SkillsStep({ help, pending }: StepBodyProps) {
  const view = useSkillsStepView(help)
  const goToStep = useOrdemStore(state => state.goToStep)
  const apply = useApplySkillPatch()
  const target = pending.length > 0 ? view.firstPending : null

  function toggle(group: SkillGroup, value: string) {
    const option = group.options.find(item => item.value === value)
    // O rádio marcado continua marcado: a troca é tocar em outro.
    if (!option || (group.kind === 'radio' && option.checked)) return
    const next = toggleChoice(group.chosen, value, group.counter.total, group.swaps)
    if (next) apply(group.patch(next))
  }

  const missing = view.missing
  return (
    <div className="grid gap-6">
      {INTRO}
      {missing && (
        <Callout title={missing.title} text="Esta etapa junta as perícias que a origem e a classe dão.">
          {/* Sem escolha nenhuma a fazer aqui, o item que falta é o caminho até a origem ou a classe. */}
          <div data-pending-target={pending.length > 0 && target === null ? '' : undefined}>
            <Button onClick={() => goToStep(missing.step)}>{missing.button}</Button>
          </div>
        </Callout>
      )}
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      {(view.had.length > 0 || view.conditional) && (
        <StepSection title="Você já tem">
          {view.had.length > 0 && <GainList items={view.had} />}
          {view.conditional && <Note>{view.conditional}</Note>}
        </StepSection>
      )}
      {view.groups.length > 0 && (
        <StepSection title="Escolhas">
          <div className="grid gap-1">
            {view.groups.map(group => (
              <SkillChoice key={group.key} group={group} pendingTarget={target === group.key} onToggle={value => toggle(group, value)} />
            ))}
          </div>
        </StepSection>
      )}
    </div>
  )
}
