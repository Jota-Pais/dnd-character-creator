import { ChoiceGroup, type ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { CollapsibleChoice } from '../../../../../core/ui/choice/CollapsibleChoice'
import type { SkillGroup } from './skillGroups'

/**
 * As opções em pílulas: o nome e, com a Ajuda, o teste que a perícia teria com a escolha, na mesma
 * linha, para o nome da pílula ser a frase inteira ("Pontaria 2d20 +5").
 */
function toItems(group: SkillGroup): ChoiceItem<string>[] {
  return group.options.map(option => ({
    value: option.value,
    name: (
      <span>
        {option.name}
        {option.check && (
          <>
            {' '}
            <span className="text-ink-muted tabular-nums">{option.check}</span>
          </>
        )}
      </span>
    ),
    checked: option.checked,
    reason: option.reason,
    suggested: option.suggested,
  }))
}

export interface SkillChoiceProps {
  group: SkillGroup
  /** A escolha é o primeiro item que falta na etapa. */
  pendingTarget: boolean
  onToggle: (value: string) => void
}

/**
 * Uma escolha da etapa numa seção que abre e fecha (DESIGN.md, Escolha): o título diz de quem ela é
 * ("Perícias livres (Combatente)"), e, fechada, o escolhido. A que falta começa aberta, e completá-la
 * a fecha, com o foco no botão dela. As setas só levam o foco: quem marca é o toque, porque marcar
 * pode fechar a seção. Sem opção nenhuma (outra fonte deu todas), fica só a nota do porquê.
 */
export function SkillChoice({ group, pendingTarget, onToggle }: SkillChoiceProps) {
  const note = group.hidden && <p className="text-meta text-ink-faint">{group.hidden}</p>
  return (
    <CollapsibleChoice
      title={group.title}
      headingLevel={4}
      counter={group.counter}
      needsChange={group.needsChange}
      summary={group.summary}
      pendingTarget={pendingTarget}
    >
      {group.options.length === 0 ? (
        <div className="grid gap-2.5">
          <p className="text-small text-ink-muted">{group.description}</p>
          {note}
        </div>
      ) : (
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
          {note}
        </ChoiceGroup>
      )}
    </CollapsibleChoice>
  )
}
