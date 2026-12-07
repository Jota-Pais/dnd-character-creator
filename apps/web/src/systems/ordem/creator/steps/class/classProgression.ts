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
 * As linhas das Tabelas 1.3 a 1.5 que o motor conhece pela cadência (a trilha, os poderes de classe,
 * os aumentos de atributo, os graus de treinamento e a Versatilidade), com as palavras das tabelas. Os
 * degraus da habilidade de classe (o Ataque Especial no NEX 25%, a Engenhosidade no 40%, os círculos
 * do Ocultista) o motor não tem como dado: ficam no texto da habilidade.
 */
export function getClassProgressionRows(cls: OrdemClass): ProgressionRow[] {
  const byNex = new Map<number, string[]>()
  const add = (nexes: readonly number[], label: string) => {
    for (const nex of nexes) byNex.set(nex, [...(byNex.get(nex) ?? []), label])
  }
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
