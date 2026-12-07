import type { SheetToggle } from '@rpg/rules/systems/dnd5e/types/session'
import { ChoiceGroup } from '../../../../core/ui/choice/ChoiceGroup'
import { Option } from '../../../../core/ui/choice/Option'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import type { AmountField, SelfTarget, TempHpChoice, TypedAmounts } from './castOptions'

/** O que a folha diz quando falta o número da mesa, no campo que falta. */
const MISSING = 'Digite o que rolou, ou desmarque “Em você?”.'

const FIELD_LABEL: Record<AmountField, string> = {
  heal: 'Cura que você rolou',
  tempHp: 'PV temporários que você rolou',
  maxHp: 'Aumento do PV máximo',
}

/**
 * O "Em você?" da folha de conjurar: a caixa (ou, no alcance pessoal, a frase que diz que é sempre em
 * você), o efeito que fica em você, os números que a mesa rolou e, com PV temporários que já existem,
 * manter ou trocar (pág. 200). O que falta, depois do toque no "Conjurar", vai ao erro do campo, numa
 * região viva montada vazia; `missingTurn` muda a cada toque, e a frase repetida é dita de novo.
 */
export function SelfTargetFields({ toggle, concentration, target, onSelf, onSelfChange, typed, onType, currentTempHp, onTempHpChoice, missingTurn }: {
  toggle: SheetToggle | undefined
  /** A magia pede concentração: o efeito em você acaba junto com ela. */
  concentration: boolean
  target: SelfTarget
  onSelf: boolean
  onSelfChange: (onSelf: boolean) => void
  typed: TypedAmounts
  onType: (field: AmountField, value: string) => void
  currentTempHp: number
  onTempHpChoice: (choice: TempHpChoice) => void
  /** O toque que achou o número faltando; null sem a mensagem. */
  missingTurn: number | null
}) {
  const staying = onSelf && toggle
    ? `Fica em você: ${toggle.label}, na seção Efeitos ativos${concentration ? ', e acaba junto com a sua concentração' : ''}.`
    : undefined
  const fields = (['heal', 'tempHp', 'maxHp'] as const).filter(field => target.asks[field])
  return (
    <div className="grid gap-3">
      {toggle?.selfOnly ? (
        <div className="grid gap-1 font-sans">
          <p className="text-body text-ink">Em você: o alcance é pessoal.</p>
          {staying && <p className="text-small text-ink-muted">{staying}</p>}
        </div>
      ) : (
        <Option kind="checkbox" checked={onSelf} onToggle={() => onSelfChange(!onSelf)} name="Em você?" line={staying} />
      )}
      {onSelf && fields.map(field => (
        <NumberField
          key={field}
          label={FIELD_LABEL[field]}
          value={typed[field]}
          onValueChange={value => onType(field, value)}
          error={missingTurn !== null && target.missing === field ? MISSING : null}
          errorKey={missingTurn ?? undefined}
          className="max-w-56"
        />
      ))}
      {onSelf && target.choice && target.amounts.tempHp !== null && (
        <ChoiceGroup
          label="PV temporários"
          description={`Já tem ${currentTempHp} PV temporários, e eles não se somam (pág. 200):`}
          kind="radio"
          layout="picks"
          items={[
            { value: 'keep', name: `Manter ${currentTempHp}`, checked: target.choice === 'keep' },
            { value: 'replace', name: `Ficar com ${target.amounts.tempHp}`, checked: target.choice === 'replace' },
          ]}
          onToggle={onTempHpChoice}
        />
      )}
      {onSelf && target.fixedMaxHp !== null && (
        <p className="font-sans text-small text-ink-muted">O seu PV máximo e o atual sobem {target.fixedMaxHp}.</p>
      )}
    </div>
  )
}
