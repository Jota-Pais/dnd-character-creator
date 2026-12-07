import type { ComponentType } from 'react'
import type { PlayTabProps } from './usePlayView'
import { ActionsTab } from './actions/ActionsTab'
import { ChecksTab } from './checks/ChecksTab'
import { MagicTab } from './magic/MagicTab'
import { NotesTab } from './notes/NotesTab'
import { RulesTab } from './rules/RulesTab'
import { StatusTab } from './status/StatusTab'

export type PlayTabId = 'checks' | 'actions' | 'magic' | 'rules' | 'status' | 'notes'

export type PlayTab = {
  id: PlayTabId
  label: string
  /** O que a aba vai mostrar, para o espaço reservado enquanto ela não existe. */
  hint: string
  /** O conteúdo da aba. Sem ele, a tela mostra o espaço reservado com o `hint`. */
  component?: ComponentType<PlayTabProps>
}

/**
 * Abas da tela de jogo, na ordem em que aparecem. Para plugar uma aba, crie o componente (que
 * recebe `PlayTabProps`) e ponha em `component` — a `PlayScreen` não muda.
 *
 * As abas são o `Tabs` do Grimório (core/ui/navigation), com o teclado e o deslizar de lá.
 *
 * Rótulos de uma palavra: no celular as abas dividem a largura (360 px) em colunas iguais, sem
 * rolagem escondida — seis abas, sem 7ª (decisão de 2026-10-30): uma a mais apertaria os alvos de
 * toque. A aba Ações (a antiga Ataques) traz os ataques no grupo Ação, com o checklist do turno no
 * topo. A aba Magia é o grimório (onda `grimorio`): os espaços e as magias por conjuração com o
 * Conjurar, o que o `hint` diz; o texto inteiro de cada magia fica em Regras, só leitura, junto das
 * características, e os recursos (Fúria, Chi…), em Estado.
 */
export const PLAY_TABS: readonly PlayTab[] = [
  { id: 'checks', label: 'Testes', hint: 'Atributos, testes de resistência e perícias, com o que rolar em cada um.', component: ChecksTab },
  { id: 'actions', label: 'Ações', hint: 'O que fazer no turno: atacar, a ação bônus, a reação e o resto, com o custo e o checklist do turno.', component: ActionsTab },
  { id: 'magic', label: 'Magia', hint: 'Espaços de magia, o grimório com o Conjurar e a CD e o ataque de magia.', component: MagicTab },
  { id: 'rules', label: 'Regras', hint: 'Suas magias, características, traços e talentos, com a regra inteira a um toque.', component: RulesTab },
  { id: 'status', label: 'Estado', hint: 'Condições, exaustão, concentração, descansos e os usos das suas características.', component: StatusTab },
  { id: 'notes', label: 'Notas', hint: 'Suas anotações da sessão; com os dados do app, o rolador livre e o histórico de rolagens.', component: NotesTab },
]

