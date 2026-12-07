import { createElement, type ComponentType, type ReactNode } from 'react'
import { Dices, HeartPulse, Search, Sparkles, Swords, type LucideIcon } from 'lucide-react'
import type { PlaySheet } from '@rpg/rules/systems/dnd5e/types/playState'
import type { PlayTabProps } from './usePlayView'
import { ActionsTab } from './actions/ActionsTab'
import { ChecksTab } from './checks/ChecksTab'
import { MagicTab } from './magic/MagicTab'
import { RulesTab } from './rules/RulesTab'
import { StatusTab } from './status/StatusTab'

export type PlayTabId = 'actions' | 'checks' | 'magic' | 'status' | 'rules'

export type PlayTab = {
  id: PlayTabId
  label: string
  /** O ícone do Lucide, em 22 px, ao lado do rótulo: a aba se chama pelo rótulo. */
  icon: ReactNode
  /** O conteúdo da aba, que recebe `PlayTabProps`. */
  component: ComponentType<PlayTabProps>
}

const icon = (Icon: LucideIcon) => createElement(Icon, { size: 22, strokeWidth: 1.75 })

/**
 * As abas do jogo, embaixo, na ordem do uso na mesa (redesenho Grimório, C6): Ações (o turno, com
 * os favoritos no topo; o jogo abre nela), Testes, Magia (só para quem conjura: `getPlayTabs`),
 * Estado (efeitos, condições, descansos, equipamento, bolsa e recursos) e Regras (a busca na
 * ficha). As notas da sessão e as configurações ficam no "⋯" do topo.
 *
 * Rótulos de uma palavra: no celular as abas dividem a largura (360 px) em colunas iguais, com o
 * ícone em cima. Para plugar uma aba, crie o componente e ponha aqui; a `PlayScreen` não muda.
 */
export const PLAY_TABS: readonly PlayTab[] = [
  { id: 'actions', label: 'Ações', icon: icon(Swords), component: ActionsTab },
  { id: 'checks', label: 'Testes', icon: icon(Dices), component: ChecksTab },
  { id: 'magic', label: 'Magia', icon: icon(Sparkles), component: MagicTab },
  { id: 'status', label: 'Estado', icon: icon(HeartPulse), component: StatusTab },
  { id: 'rules', label: 'Regras', icon: icon(Search), component: RulesTab },
]

/** A aba em que o jogo abre, sem outra lembrada no aparelho. */
export const DEFAULT_PLAY_TAB: PlayTabId = 'actions'

/**
 * Conjura alguma magia: tem magia no grimório (de classe, de talento, da raça ou da subclasse) ou
 * espaço de magia, do pool ou de Pacto. Só quem conjura vê a aba Magia.
 */
export function castsSpells(sheet: PlaySheet): boolean {
  return sheet.spellbook.length > 0 || sheet.spellSlots.some(slots => slots > 0) || sheet.pactSlots !== null
}

/** As abas desta ficha: a Magia só para quem conjura. */
export function getPlayTabs(sheet: PlaySheet): readonly PlayTab[] {
  return castsSpells(sheet) ? PLAY_TABS : PLAY_TABS.filter(tab => tab.id !== 'magic')
}

/**
 * A aba que abre: a lembrada no aparelho, se esta ficha a tem (a Magia de outra ficha, que conjura,
 * não vale numa que não conjura); senão, a primeira, Ações.
 */
export function resolvePlayTab(tabs: readonly PlayTab[], remembered: string | null): PlayTabId {
  return tabs.find(tab => tab.id === remembered)?.id ?? DEFAULT_PLAY_TAB
}
