import { toggleChoice } from '@rpg/rules/systems/dnd5e/utils/choiceToggle'
import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'
import { GainList } from '../../../../../core/ui/content/GainList'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useCharacterStore } from '../../../stores/characterStore'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import type { StepBodyProps } from '../types'
import { useApplyProficiencyPatch } from './applyPatch'
import { ProficiencyChoice, SubstituteChoice } from './ProficiencyChoice'
import type { ProficiencyGroup } from './proficiencyGroups'
import { useProficienciesStepView } from './useProficienciesStepView'

const INTRO = (
  <StepIntro
    title="Escolha perícias, ferramentas e idiomas"
    lead="O que a classe, a raça, o antecedente e os talentos dão: o que você já tem e o que falta escolher."
  />
)

/**
 * A etapa Perícias e idiomas (o protótipo, sPericias; fluxos F2, passo 7): o que vem pronto de cada
 * fonte, em texto, e cada escolha numa seção que abre e fecha, de quem ela é. Toda escolha continua
 * no campo da fonte dela no draft. Sem a classe ou o antecedente, a etapa só leva até eles.
 *
 * O foco: ao abrir, a etapa não o toma. O toque numa pílula a marca no lugar; a seção que se completa
 * fecha e leva o foco ao botão dela (`CollapsibleChoice`).
 */
export function ProficienciesStep({ help, pending }: StepBodyProps) {
  const view = useProficienciesStepView(help)
  const goToStep = useCharacterStore(state => state.goToStep)
  const apply = useApplyProficiencyPatch()
  const target = pending.length > 0 ? view.firstPending : null

  function toggle(group: ProficiencyGroup, value: string) {
    const option = group.options.find(item => item.value === value)
    // O rádio marcado continua marcado: a troca é tocar em outro.
    if (!option || (group.kind === 'radio' && option.checked)) return
    const next = toggleChoice(group.chosen, value, group.counter.total, group.swaps)
    if (next) apply(group.patch(next))
  }

  if (view.missing) {
    const missing = view.missing
    return (
      <div className="grid gap-6">
        {INTRO}
        <Callout title={missing.title} text="Esta etapa junta o que a classe, a raça e o antecedente dão.">
          <div data-pending-target={pending.length > 0 ? '' : undefined}>
            <Button onClick={() => goToStep(missing.step)}>{missing.button}</Button>
          </div>
        </Callout>
      </div>
    )
  }

  return (
    <div className="grid gap-6">
      {INTRO}
      {view.help && <Callout tone="help" title="Ajuda ligada." text={view.help} />}
      {view.had.length > 0 && (
        <StepSection title="Você já tem">
          <GainList items={view.had} />
        </StepSection>
      )}
      <StepSection title="Escolhas">
        {view.groups.length === 0 ? (
          <p className="text-small text-ink-muted">Nada a escolher: tudo vem pronto da classe, da raça e do antecedente.</p>
        ) : (
          <div className="grid gap-1">
            {view.groups.map(group => {
              const Choice = group.optional ? SubstituteChoice : ProficiencyChoice
              return <Choice key={group.key} group={group} pendingTarget={target === group.key} onToggle={value => toggle(group, value)} />
            })}
          </div>
        )}
      </StepSection>
    </div>
  )
}
