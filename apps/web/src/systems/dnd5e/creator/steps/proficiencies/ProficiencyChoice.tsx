import { useId } from 'react'
import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import type { ProficiencyGroup } from './proficiencyGroups'

/**
 * As opções em pílulas: o nome e, ao lado, o bônus que a perícia teria (com a Ajuda) ou o que o idioma
 * é ("exótico", e quem o fala com a Ajuda). Tudo numa linha só dentro da pílula, para o nome dela ser
 * a frase inteira ("Atletismo +5").
 */
function toItems(group: ProficiencyGroup): ChoiceItem<string>[] {
  return group.options.map(option => ({
    value: option.value,
    name: (
      <span>
        {option.name}
        {option.bonus && (
          <>
            {' '}
            <span className="text-ink-muted tabular-nums">{option.bonus}</span>
          </>
        )}
        {option.meta && (
          <>
            {' '}
            <span className="text-ink-faint">· {option.meta}</span>
          </>
        )}
      </span>
    ),
    checked: option.checked,
    reason: option.reason,
    suggested: option.suggested,
  }))
}

/** O que vem embaixo das opções: o que não aparece e por quê, e a nota dos idiomas exóticos. */
function GroupNotes({ group }: { group: ProficiencyGroup }) {
  return (
    <>
      {group.hidden && <p className="text-meta text-ink-faint">{group.hidden}</p>}
      {group.note && <p className="text-meta text-ink-faint">{group.note}</p>}
    </>
  )
}

export interface ProficiencyChoiceProps {
  group: ProficiencyGroup
  /** O grupo é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  onToggle: (value: string) => void
}

/**
 * Uma escolha da etapa numa seção que abre e fecha (DESIGN.md, Escolha): o título diz de quem ela é
 * ("Perícias da classe (Guerreiro)"), e, fechada, o escolhido. A que falta começa aberta, e completá-la
 * a fecha, com o foco no botão dela. As setas só levam o foco: quem marca é o toque, porque marcar
 * pode fechar a seção.
 */
export function ProficiencyChoice({ group, pendingTarget, onToggle }: ProficiencyChoiceProps) {
  return (
    <CollapsibleChoice
      title={group.title}
      headingLevel={4}
      counter={group.counter}
      needsChange={group.needsChange}
      summary={group.summary}
      pendingTarget={pendingTarget}
    >
      <ChoiceGroup
        label={group.label}
        description={group.description}
        kind={group.kind}
        layout="picks"
        activation="manual"
        counter={group.counter}
        needsChange={group.needsChange}
        limitReason={group.limitReason}
        items={toItems(group)}
        onToggle={onToggle}
      >
        <GroupNotes group={group} />
      </ChoiceGroup>
    </CollapsibleChoice>
  )
}

/**
 * A substituta do antecedente (PHB p. 127): opcional, então aberta e sem contador, que pediria a
 * escolha. Ela só pende quando a marcada deixou de valer, e aí a seção é o item que falta.
 */
export function SubstituteChoice({ group, pendingTarget, onToggle }: ProficiencyChoiceProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} data-pending-target={pendingTarget ? '' : undefined} className="grid gap-2.5 border-t border-line pt-3">
      <h4 id={id} className="font-sans text-body font-semibold text-ink">
        {group.title}
      </h4>
      <ChoiceGroup
        label={group.label}
        description={group.description}
        kind="checkbox"
        layout="picks"
        counter={group.counter}
        limitReason={group.limitReason}
        items={toItems(group)}
        onToggle={onToggle}
      >
        <GroupNotes group={group} />
      </ChoiceGroup>
    </section>
  )
}
