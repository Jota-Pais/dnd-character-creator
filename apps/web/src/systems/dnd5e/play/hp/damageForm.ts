import type { DamageTypeId } from '@rpg/rules/systems/dnd5e/types/damage'
import type { DamageInput } from '@rpg/rules/systems/dnd5e/types/playState'
import { describeDamageDefenses, type SheetDamageDefense } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import {
  choiceToDamageType, getDefendedDamageTypes, getDefenseQuestions, getDefensesForTypes, type DamageTypeChoice,
  type DefenseQuestion,
} from './hpEntry'

/** A 2ª parcela do dano: o valor digitado e o tipo escolhido. */
export type SecondPart = { text: string; type: DamageTypeChoice | null }

/** O que a folha sabe do dano além do número: o tipo, a 2ª parcela e as caixas marcadas. */
export type DamageChoices = {
  type: DamageTypeChoice | null
  second: SecondPart | null
  /** As situações das defesas condicionais confirmadas ("de magia"). */
  confirmed: string[]
  /** As exceções marcadas, que cancelam uma defesa ("arma mágica ou de prata"). */
  excepted: string[]
  resisted: boolean
  critical: boolean
  knockout: boolean
}

/** Nada marcado: a folha abre assim, e volta assim ao trocar de lado ou depois de aplicar. */
export const NO_DAMAGE_CHOICES: DamageChoices = {
  type: null, second: null, confirmed: [], excepted: [], resisted: false, critical: false, knockout: false,
}

/** Lê o número digitado: inteiro de 0 para cima, ou null. */
export function parseAmount(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null
  return Number(text.trim())
}

/** O dano como a folha o mostra agora, com as defesas em vigor. */
export type DamageForm = {
  /** Os tipos com defesa, os chips. Vazio: sem chips nem 2ª parcela, um dano só e sem tipo. */
  types: DamageTypeId[]
  /** A 2ª parcela, só com os chips. */
  second: SecondPart | null
  secondAmount: number | null
  /** As caixas que o dano pede, das defesas que alcançam os tipos das parcelas. */
  questions: { conditions: DefenseQuestion[]; exceptions: DefenseQuestion[] }
  /** As caixas marcadas que estão à vista: a de um tipo desmarcado depois não vale. */
  conditionalDefenses: string[]
  exceptions: string[]
  /** O que os tipos escolhidos vão fazer, com as caixas como estão (a linha embaixo dos chips). */
  typeLines: string[]
}

/**
 * Lê as escolhas do dano contra as defesas em vigor (da ficha e das condições), com o mesmo critério
 * do pipeline (`applyDamage`): a linha dos tipos diz só o que vai valer.
 */
export function readDamageForm(choices: DamageChoices, defenses: readonly SheetDamageDefense[]): DamageForm {
  const types = getDefendedDamageTypes(defenses)
  const second = types.length > 0 ? choices.second : null
  const partTypes = types.length > 0
    ? [choiceToDamageType(choices.type), ...(second ? [choiceToDamageType(second.type)] : [])]
    : [undefined]
  const questions = getDefenseQuestions(defenses, partTypes)
  const conditionalDefenses = questions.conditions.map(q => q.text).filter(q => choices.confirmed.includes(q))
  const exceptions = questions.exceptions.map(q => q.text).filter(q => choices.excepted.includes(q))
  const chosenTypes = partTypes.filter((t): t is DamageTypeId => t !== undefined)
  return {
    types,
    second,
    secondAmount: second ? parseAmount(second.text) : null,
    questions,
    conditionalDefenses,
    exceptions,
    typeLines: describeDamageDefenses(getDefensesForTypes(defenses, chosenTypes, { conditionalDefenses, exceptions })),
  }
}

/**
 * O dano que vai ao `applyDamage`: o valor do campo e, com a 2ª parcela, as duas parcelas com o
 * tipo de cada uma. O crítico só conta a 0 PV, e o nocaute só para quem está de pé (pág. 200).
 */
export function buildDamageInput(
  amount: number,
  choices: DamageChoices,
  form: DamageForm,
  { atZero, canBeKnockedOut }: { atZero: boolean; canBeKnockedOut: boolean },
): DamageInput {
  const firstType = form.types.length > 0 ? choiceToDamageType(choices.type) : undefined
  const secondType = form.second ? choiceToDamageType(form.second.type) : undefined
  const parts = form.second && form.secondAmount !== null
    ? [
      { amount, ...(firstType ? { damageType: firstType } : {}) },
      { amount: form.secondAmount, ...(secondType ? { damageType: secondType } : {}) },
    ]
    : null
  return {
    amount: amount + (form.secondAmount ?? 0),
    resisted: choices.resisted,
    critical: atZero && choices.critical,
    ...(parts ? { parts } : firstType ? { damageType: firstType } : {}),
    ...(form.conditionalDefenses.length > 0 ? { conditionalDefenses: form.conditionalDefenses } : {}),
    ...(form.exceptions.length > 0 ? { exceptions: form.exceptions } : {}),
    ...(canBeKnockedOut && choices.knockout ? { knockout: true } : {}),
  }
}
