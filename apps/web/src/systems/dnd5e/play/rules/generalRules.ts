import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import type { ActionDeclaration, ActionTiming } from '@rpg/rules/systems/dnd5e/types/actions'
import { COMBAT_ACTIONS, getSheetActions } from '@rpg/rules/systems/dnd5e/utils/actionUtils'
import { actionFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { REST_RULES } from '@rpg/rules/systems/dnd5e/utils/restRules'
import { CONDITIONS, EXHAUSTION } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { asBulletList, ruleExcerpt } from './ruleExcerpt'
import type { RuleEntry, RuleSection, RuleSectionId } from './ruleTypes'

/*
 * As regras de todo personagem na aba Regras: as ações em combate, as condições e o descanso. O
 * texto é o dos dados do motor (o resumo das ações, o do livro nas condições e no descanso), nunca
 * escrito aqui; daqui sai só o arranjo da lista e da folha.
 */

/** O momento da ação, depois do nome dela, como na aba Ações ("ação bônus"). */
const TIMING: Record<ActionTiming, string> = {
  action: 'ação',
  bonusAction: 'ação bônus',
  reaction: 'reação',
  free: 'livre',
  movement: 'movimento',
  special: 'especial',
}

/** Uma seção de um bloco e um grupo só, sem subtítulo. */
export function flatSection(id: RuleSectionId, title: string, entries: RuleEntry[]): RuleSection {
  return { id, title, blocks: [{ label: null, groups: [{ title: null, entries }] }] }
}

/** Quando a ação acontece: o momento ou, no agarrão e no encontrão, "dentro de Atacar". */
function describeWhen(action: ActionDeclaration): string {
  if (!action.partOf) return TIMING[action.timing]
  const parent = COMBAT_ACTIONS.find(a => a.id === action.partOf)
  return `dentro de ${parent?.name ?? action.partOf}`
}

/**
 * As ações em combate (págs. 192-197, `COMBAT_ACTIONS`): as dezesseis, na ordem dos dados, com o
 * resumo do livro, o mesmo do "?" da aba Ações, e o gatilho da reação. Todas ficam na lista, para
 * consulta; a estrela, só nas que a ficha tem (`getSheetActions`: o ataque com a outra mão pede o par
 * de armas, e Conjurar uma Magia, quem conjura), as que os Favoritos acham no topo da aba Ações.
 */
export function combatActionsSection(draft: CharacterDraft): RuleSection {
  const onSheet = new Set(getSheetActions(draft).map(a => a.id))
  return flatSection('combat', 'Ações em combate', COMBAT_ACTIONS.map(action => {
    const when = describeWhen(action)
    const summary = action.summary ?? ''
    return {
      key: `combat:${action.id}`,
      name: action.name,
      meta: when,
      line: ruleExcerpt(summary),
      detail: {
        kind: 'text',
        kicker: `Ação em combate · ${when} · pág. ${action.page}`,
        text: summary,
        facts: action.trigger ? [{ label: 'Gatilho', value: action.trigger }] : [],
      },
      ...(onSheet.has(action.id) ? { favoriteId: actionFavoriteId(action.id) } : {}),
    }
  }))
}

/** A exaustão com a tabela dos seis níveis, cumulativos, embaixo do texto (`EXHAUSTION.levels`). */
function describeExhaustion(): string {
  const levels = EXHAUSTION.levels.map(row => `- Nível ${row.level}: ${row.text}`)
  return [asBulletList(EXHAUSTION.text), '## Níveis de exaustão', ...levels].join('\n')
}

/**
 * As condições do Apêndice A (`conditions.json`): as quinze, em ordem alfabética como no livro, com
 * a exaustão no lugar dela e a tabela dos níveis. O texto é o do livro, um tópico por linha.
 */
export function conditionsSection(): RuleSection {
  const rows = [
    ...CONDITIONS.map(c => ({ id: c.id, name: c.name, page: c.page, first: c.text[0] ?? '', text: asBulletList(c.text) })),
    { id: EXHAUSTION.id, name: EXHAUSTION.name, page: EXHAUSTION.page, first: EXHAUSTION.text[0] ?? '', text: describeExhaustion() },
  ].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return flatSection('conditions', 'Condições', rows.map(row => ({
    key: `condition:${row.id}`,
    name: row.name,
    meta: null,
    line: ruleExcerpt(row.first),
    detail: { kind: 'text', kicker: `Condição · pág. ${row.page}`, text: row.text, facts: [] },
  })))
}

/** O descanso curto e o longo (pág. 188, `REST_RULES`), com o texto do livro. */
export function restSection(): RuleSection {
  return flatSection('rest', 'Descanso', REST_RULES.map(rule => ({
    key: `rest:${rule.id}`,
    name: rule.name,
    meta: null,
    line: ruleExcerpt(rule.text[0] ?? ''),
    detail: { kind: 'text', kicker: `Descanso · pág. ${rule.page}`, text: rule.text.join('\n'), facts: [] },
  })))
}
