import { useRef } from 'react'
import { flushSync } from 'react-dom'
import type { DamageTypeId } from '@rpg/rules/systems/dnd5e/types/damage'
import { formatDefenseConditionQuestion } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getDamageType } from '@rpg/rules/systems/dnd5e/utils/damageTypes'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { ChoiceGroup, type ChoiceItem } from '../../../../core/ui/choice/ChoiceGroup'
import { Section } from '../../../../core/ui/content/Section'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import type { DamageChoices, DamageForm } from './damageForm'
import type { DamageTypeChoice } from './hpEntry'

const firstUpper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const toggleIn = (list: string[], item: string) =>
  list.includes(item) ? list.filter(x => x !== item) : [...list, item]

/**
 * Os chips de tipo de uma parcela: os tipos com defesa, depois o "Outro tipo". Tocar no marcado o
 * desmarca (o dano fica sem tipo, como sem defesa nenhuma); os chips não somem com o toque, e o foco
 * fica neles.
 */
function typeItems(types: DamageTypeId[], value: DamageTypeChoice | null): ChoiceItem<DamageTypeChoice>[] {
  return [
    ...types.map(id => ({ value: id, name: getDamageType(id).name, checked: value === id })),
    { value: 'other' as const, name: 'Outro tipo', checked: value === 'other' },
  ]
}

/** O que cada caixa do dano liga, pelo valor dela no grupo. */
type CheckValue = `condition:${string}` | `exception:${string}` | 'resisted' | 'critical' | 'knockout'

/**
 * O dano além do número. Quem tem defesa por tipo (da ficha ou de condição: Resistência Infernal,
 * Petrificado) escolhe o tipo nos chips, e a defesa se aplica sozinha; "Adicionar outra parcela"
 * separa um dano de dois tipos. A defesa condicional vira caixa desligada ("Dano de magia?"), e a
 * exceção, caixa que a cancela ("Arma mágica ou de prata?"). Depois, as caixas de sempre: a
 * resistência marcada à mão, o crítico a 0 PV e o nocaute de quem está de pé.
 */
export function DamageOptions({ form, choices, onChange, atZero, canBeKnockedOut, secondError, secondDescribedBy }: {
  form: DamageForm
  choices: DamageChoices
  onChange: (next: DamageChoices) => void
  atZero: boolean
  canBeKnockedOut: boolean
  /** O texto da 2ª parcela que não é número. */
  secondError: string | null
  /** A região que diz o que impede o "Aplicar", quando é a 2ª parcela vazia. */
  secondDescribedBy: string | undefined
}) {
  const addPartRef = useRef<HTMLButtonElement>(null)
  const removePartRef = useRef<HTMLButtonElement>(null)
  const { second } = form
  const set = (patch: Partial<DamageChoices>) => onChange({ ...choices, ...patch })
  const pickType = (current: DamageTypeChoice | null, next: DamageTypeChoice) => (current === next ? null : next)

  // "Adicionar outra parcela" e "Tirar a 2ª parcela" trocam de lugar: o foco passa de um ao outro,
  // nunca ao campo da parcela, que abriria o teclado do celular.
  function addPart() {
    flushSync(() => set({ second: { text: '', type: null } }))
    removePartRef.current?.focus()
  }

  function removePart() {
    flushSync(() => set({ second: null }))
    addPartRef.current?.focus()
  }

  const checks: ChoiceItem<CheckValue>[] = [
    ...form.questions.conditions.map(q => ({
      value: `condition:${q.text}` as const,
      name: `${formatDefenseConditionQuestion(q.text)} (${q.sources.join(', ')})`,
      checked: choices.confirmed.includes(q.text),
    })),
    ...form.questions.exceptions.map(q => ({
      value: `exception:${q.text}` as const,
      name: `${firstUpper(q.text)}? (anula ${q.sources.join(', ')})`,
      checked: choices.excepted.includes(q.text),
    })),
    { value: 'resisted', name: 'Tenho resistência a esse dano', line: 'Sofro a metade.', checked: choices.resisted },
    ...(atZero
      ? [{ value: 'critical' as const, name: 'Foi acerto crítico', line: 'Conta 2 fracassos.', checked: choices.critical }]
      : []),
    ...(canBeKnockedOut
      ? [{ value: 'knockout' as const, name: 'Fui nocauteado', line: 'O atacante escolheu, corpo a corpo (pág. 200).', checked: choices.knockout }]
      : []),
  ]

  function toggleCheck(value: CheckValue) {
    if (value.startsWith('condition:')) set({ confirmed: toggleIn(choices.confirmed, value.slice('condition:'.length)) })
    else if (value.startsWith('exception:')) set({ excepted: toggleIn(choices.excepted, value.slice('exception:'.length)) })
    else if (value === 'resisted') set({ resisted: !choices.resisted })
    else if (value === 'critical') set({ critical: !choices.critical })
    else set({ knockout: !choices.knockout })
  }

  // Com a 2ª parcela, cada grupo de chips ganha o título da parcela dele; sem ela, o título da seção basta.
  const firstGroup = second ? { title: 'Tipo da 1ª parcela', headingLevel: 4 as const } : { label: 'Tipo do dano' }

  return (
    <div className="grid gap-5">
      {form.types.length > 0 && (
        <Section title="Tipo do dano" level={3}>
          <ChoiceGroup
            {...firstGroup}
            kind="radio"
            layout="picks"
            items={typeItems(form.types, choices.type)}
            onToggle={type => set({ type: pickType(choices.type, type) })}
          />
          {second && (
            <div className="grid gap-3 pt-1">
              <NumberField
                label="Quanto de dano da 2ª parcela"
                placeholder="0"
                value={second.text}
                onValueChange={text => set({ second: { ...second, text } })}
                error={secondError}
                aria-describedby={secondDescribedBy}
              />
              <ChoiceGroup
                title="Tipo da 2ª parcela"
                headingLevel={4}
                kind="radio"
                layout="picks"
                items={typeItems(form.types, second.type)}
                onToggle={type => set({ second: { ...second, type: pickType(second.type, type) } })}
              />
            </div>
          )}
          {form.typeLines.map(line => (
            <p key={line} className="text-small text-success">{line}</p>
          ))}
          <div>
            {second ? (
              <LinkButton ref={removePartRef} onClick={removePart}>Tirar a 2ª parcela</LinkButton>
            ) : (
              <LinkButton ref={addPartRef} onClick={addPart}>Adicionar outra parcela</LinkButton>
            )}
          </div>
        </Section>
      )}
      <ChoiceGroup label="Sobre este dano" kind="checkbox" items={checks} onToggle={toggleCheck} />
    </div>
  )
}
