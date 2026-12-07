import { countLabel, joinPt } from '@rpg/rules/core/utils/text'
import type { AttributeId } from '@rpg/rules/systems/ordem/types/attribute'
import type { OrdemAttributes, OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { formatDicePool, getDicePool } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { deriveStats } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { CREATOR_STEP_LABELS } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getMaxCapacity } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { SKILLS } from '@rpg/rules/systems/ordem/utils/skillUtils'

/** A Ajuda de um atributo: o que o valor quer dizer na rolagem e o que ele soma na ficha. */
export interface AttributeHelp {
  roll: string
  sheet: string
}

/** A faixa da Ajuda: a rolagem e a escala do livro (regras-atributos.md). */
export const ATTRIBUTES_HELP =
  'Num teste, você rola um d20 por ponto do atributo da perícia e fica com o melhor resultado. ' +
  '1 é a média humana; 2 e 3, acima da média; 4 e 5, extraordinário; 0, abaixo da média.'

function rollLine(id: AttributeId, value: number): string {
  const skills = joinPt(SKILLS.filter(skill => skill.attribute === id).map(skill => skill.name))
  const pool = formatDicePool(getDicePool(value))
  // O 0 a ficha mostra como 0 dados (decisão do dono de 2026-08-02, no `getDicePool`); a Ajuda diz
  // também o que o livro manda rolar, para a linha não pedir uma rolagem sem dados.
  if (value <= 0) return `Nos testes de ${skills}, a ficha mostra ${pool}: com 0, o livro manda rolar 2d20 e ficar com o pior.`
  return `Nos testes de ${skills}, você rola ${pool} e fica com o melhor.`
}

function adds(value: number): string {
  if (value > 0) return `Soma ${value}`
  return value < 0 ? `Tira ${-value}` : 'Não soma nada'
}

/** " Com Combatente, no NEX 5%, a fórmula da classe dá 28 PV.": o total, quando há classe. */
function classTotal(draft: OrdemCharacterDraft, atNex: OrdemAttributes, stat: 'hp' | 'pe'): string {
  const cls = draft.class ? getOrdemClass(draft.class) : undefined
  if (!cls) return ''
  const total = deriveStats(cls, atNex, draft.nex)[stat]
  return ` Com ${cls.name}, no NEX ${draft.nex}%, a fórmula da classe dá ${total} ${stat === 'hp' ? 'PV' : 'PE'}.`
}

function intellectLine(draft: OrdemCharacterDraft, value: number): string {
  // As perícias a mais o motor conta pelo Intelecto da criação (`getRequiredFreeSkillCount`).
  const base = draft.attributes.intellect
  const count = base > 0
    ? `Dá ${countLabel(base, 'perícia treinada', 'perícias treinadas')} a mais, à sua escolha, na etapa ${CREATOR_STEP_LABELS.skills}`
    : 'Não dá perícia treinada a mais'
  return base === value ? `${count}.` : `${count}, pelo valor da criação (${base}).`
}

function sheetLine(draft: OrdemCharacterDraft, id: AttributeId, atNex: OrdemAttributes): string {
  const value = atNex[id]
  switch (id) {
    case 'agility':
      return `${adds(value)} na Defesa (10 + Agilidade + proteção).`
    case 'strength':
      return `Carga de ${getMaxCapacity(value)} espaços. ${adds(value)} no dano corpo a corpo e com armas de arremesso.`
    case 'intellect':
      return intellectLine(draft, value)
    case 'presence':
      return `${adds(value)} nos PE do início e de cada novo NEX.${classTotal(draft, atNex, 'pe')}`
    case 'vigor':
      return `${adds(value)} nos PV do início e de cada novo NEX.${classTotal(draft, atNex, 'hp')}`
  }
}

/** A Ajuda de um atributo, com o valor dele no NEX da ficha. */
export function getAttributeHelp(draft: OrdemCharacterDraft, id: AttributeId, atNex: OrdemAttributes): AttributeHelp {
  return { roll: rollLine(id, atNex[id]), sheet: sheetLine(draft, id, atNex) }
}
