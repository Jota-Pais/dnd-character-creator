import type { ClassAbilityStep, OrdemClass, OrdemClassId } from '../types/class'
import classesData from '../data/classes.json'

export const ORDEM_CLASSES: OrdemClass[] = classesData as OrdemClass[]

export function getOrdemClass(id: OrdemClassId): OrdemClass | undefined {
  return ORDEM_CLASSES.find(c => c.id === id)
}

/**
 * Os degraus da habilidade de classe que valem no NEX: o maior alcançado de cada habilidade, na ordem
 * em que elas chegam ("Perito (3 PE, +1d8)" e "Engenhosidade (veterano)" no NEX 45%). Os valores são
 * os das Tabelas 1.3 a 1.5 (p. 25, 29 e 33; M26 da sexta auditoria).
 */
export function getClassAbilitySteps(cls: OrdemClass, nex: number): ClassAbilityStep[] {
  const reached = new Map<string, ClassAbilityStep>()
  for (const step of cls.classAbility.steps) {
    const current = reached.get(step.name)
    if (step.nex <= nex && (!current || step.nex > current.nex)) reached.set(step.name, step)
  }
  return [...reached.values()]
}

/** Quantidade de perícias treinadas de escolha livre (além das fixas/grupos de escolha), somando o bônus de Intelecto. */
export function getFreeSkillChoiceCount(cls: OrdemClass, intellect: number): number {
  return cls.skills.freeChoiceBase + intellect
}
