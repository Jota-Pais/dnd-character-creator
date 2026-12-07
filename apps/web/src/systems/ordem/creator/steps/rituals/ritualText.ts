import { joinPt } from '@rpg/rules/core/utils/text'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { OrdemElement, OrdemRitual, OrdemRitualCircle } from '@rpg/rules/systems/ordem/types/ritual'
import { getRitualCost } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getRitualDt } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { ELEMENT_NAMES, RITUALS, getRitualById } from '@rpg/rules/systems/ordem/utils/ritualUtils'
import { firstSentence } from '../../../../../core/utils/firstSentence'

/*
 * O que as etapas do Ordem dizem de cada ritual: a linha da lista, o resumo, o custo, a DT e o que a
 * folha do "Ler" mostra. O custo e a DT saem do motor (`getRitualCost`, `getRitualDt`); o resto, do
 * texto do ritual (rituals.json), sem conta. A Revisão também lê daqui.
 */

/** "1º círculo". */
export const describeCircle = (circle: number): string => `${circle}º círculo`

/** "1º círculo", "1º ou 2º círculo": os círculos que um espaço aceita. */
export const describeCircles = (circles: readonly number[]): string => `${joinPt(circles.map(circle => `${circle}º`), 'ou')} círculo`

/** Os rituais do livro na ordem da etapa: o círculo e o nome. */
export const RITUALS_BY_CIRCLE: readonly OrdemRitual[] = [...RITUALS].sort(
  (a, b) => a.circle - b.circle || a.name.localeCompare(b.name, 'pt-BR'),
)

/** Os elementos da instância: o escolhido, no ritual de mais de um, ou os do ritual. */
export function ritualElements(ritual: OrdemRitual, element?: OrdemElement | null): OrdemElement[] {
  return element && ritual.elements.length > 1 ? [element] : ritual.elements
}

/** O nome com o elemento escolhido, como o motor diz: "Amaldiçoar Arma de Sangue". */
export function ritualInstanceName(ritual: OrdemRitual, element?: OrdemElement | null): string {
  return element && ritual.elements.length > 1 ? `${ritual.name} de ${ELEMENT_NAMES[element]}` : ritual.name
}

/** O custo final com as reduções do motor: "1 PE", "0 PE (predileto −1)". */
export function describeCost({ cost, notes }: { cost: number; notes: readonly string[] }): string {
  return notes.length > 0 ? `${cost} PE (${notes.join(', ')})` : `${cost} PE`
}

/** A DT do motor para resistir ao ritual: "DT 13", "DT 15 (Especialista em Elemento +2)". */
export function describeDt({ dt, notes }: { dt: number; notes: readonly string[] }): string {
  return notes.length > 0 ? `DT ${dt} (${notes.join(', ')})` : `DT ${dt}`
}

/** A linha da opção, que a busca também procura: "1º círculo · Sangue · 1 PE". */
export function describeRitualLine(ritual: OrdemRitual, elements: readonly OrdemElement[], cost: string): string {
  return [describeCircle(ritual.circle), elements.map(element => ELEMENT_NAMES[element]).join('/'), cost].join(' · ')
}

/** O que o ritual faz, em uma frase: a primeira do texto do livro. O texto inteiro fica no "Ler". */
export function summarizeRitual(ritual: OrdemRitual): string {
  return firstSentence(ritual.description)
}

/** O texto do livro em parágrafos: o efeito e, cada um no seu, o Discente e o Verdadeiro. */
export function splitRitualText(description: string): string[] {
  return description.split(/ (?=(?:Discente|Verdadeiro) \()/u).map(part => part.trim()).filter(Boolean)
}

/**
 * O custo e a DT de cada ritual, guardados por instância: o motor refaz a ficha inteira a cada
 * pergunta, e a etapa pergunta por ritual em todos os espaços.
 */
export interface RitualNumbers {
  cost: (ritual: OrdemRitual, element?: OrdemElement | null) => string
  /** A DT, só no ritual com teste de resistência; null nos outros. */
  dt: (ritual: OrdemRitual, element?: OrdemElement | null) => string | null
}

export function makeRitualNumbers(draft: OrdemCharacterDraft): RitualNumbers {
  const costs = new Map<string, string>()
  const dts = new Map<string, string>()
  const key = (ritual: OrdemRitual, element?: OrdemElement | null) => `${ritual.id}::${element ?? ''}`
  return {
    cost(ritual, element) {
      const k = key(ritual, element)
      if (!costs.has(k)) costs.set(k, describeCost(getRitualCost(draft, ritual, element ?? undefined)))
      return costs.get(k)!
    },
    dt(ritual, element) {
      if (!ritual.resistance) return null
      const k = key(ritual, element)
      if (!dts.has(k)) dts.set(k, describeDt(getRitualDt(draft, ritual, element ?? undefined)))
      return dts.get(k)!
    },
  }
}

/** O ritual da folha do "Ler": o tipo, a ficha técnica com o custo e a DT, e o texto em parágrafos. */
export interface RitualSheetView {
  name: string
  circle: OrdemRitualCircle
  elements: OrdemElement[]
  rows: { label: string; value: string }[]
  paragraphs: string[]
}

export function getRitualSheetView(draft: OrdemCharacterDraft, ritualId: string, element: OrdemElement | null): RitualSheetView | null {
  const ritual = getRitualById(ritualId)
  if (!ritual) return null
  const numbers = makeRitualNumbers(draft)
  const dt = numbers.dt(ritual, element)
  return {
    name: ritual.name,
    circle: ritual.circle,
    elements: ritualElements(ritual, element),
    rows: [
      { label: 'Execução', value: ritual.execution },
      { label: 'Alcance', value: ritual.range },
      { label: 'Alvo ou área', value: ritual.target },
      { label: 'Duração', value: ritual.duration },
      ...(ritual.resistance ? [{ label: 'Resistência', value: dt ? `${ritual.resistance}, ${dt}` : ritual.resistance }] : []),
      { label: 'Custo', value: numbers.cost(ritual, element) },
    ],
    paragraphs: splitRitualText(ritual.description),
  }
}
