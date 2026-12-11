import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemClass } from '@rpg/rules/systems/ordem/types/class'
import {
  ATTRIBUTE_INCREASE_NEX, POWER_SLOT_NEX, SKILL_GRADE_NEX, TRILHA_FEATURE_NEX, VERSATILITY_NEX,
} from '@rpg/rules/systems/ordem/utils/progressionUtils'

/** Uma linha da progressão da classe: "NEX 50%: Aumento de atributo e versatilidade". */
export interface ProgressionRow {
  nex: number
  text: string
}

/**
 * As linhas das Tabelas 1.3 a 1.5 (p. 25, 29 e 33), com as palavras das tabelas: os degraus da
 * habilidade de classe depois do NEX inicial (o Ataque Especial no NEX 25%, a Engenhosidade no 40%, os
 * círculos do Ocultista; M26 da sexta auditoria) e o que o motor conhece pela cadência (a trilha, os
 * poderes de classe, os aumentos de atributo, os graus de treinamento e a Versatilidade). O degrau do
 * NEX inicial é a própria habilidade, que a etapa mostra à parte, com o texto.
 */
export function getClassProgressionRows(cls: OrdemClass): ProgressionRow[] {
  const byNex = new Map<number, string[]>()
  const add = (nexes: readonly number[], label: string) => {
    for (const nex of nexes) byNex.set(nex, [...(byNex.get(nex) ?? []), label])
  }
  // A habilidade de classe vem primeiro na linha, como nas tabelas: "Engenhosidade (veterano) e habilidade de trilha".
  const steps = cls.classAbility.steps
  const start = Math.min(...steps.map(step => step.nex))
  for (const step of steps) if (step.nex > start) add([step.nex], `${step.name} (${step.value})`)
  add(TRILHA_FEATURE_NEX, 'habilidade de trilha')
  add(POWER_SLOT_NEX, `poder de ${cls.name.toLowerCase()}`)
  add(ATTRIBUTE_INCREASE_NEX, 'aumento de atributo')
  add(SKILL_GRADE_NEX, 'grau de treinamento')
  add([VERSATILITY_NEX], 'versatilidade')
  return [...byNex.entries()]
    .sort(([a], [b]) => a - b)
    .map(([nex, labels]) => {
      const text = joinPt(labels)
      return { nex, text: `NEX ${nex}%: ${text.charAt(0).toUpperCase()}${text.slice(1)}` }
    })
}
