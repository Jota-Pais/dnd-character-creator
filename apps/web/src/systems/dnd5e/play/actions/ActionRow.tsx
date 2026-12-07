import { useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { SheetAction } from '@rpg/rules/systems/dnd5e/types/actions'
import { getActionGroup, hasUse } from '@rpg/rules/systems/dnd5e/utils/actionUtils'
import { actionFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { getTurnActions, performAction } from '@rpg/rules/systems/dnd5e/utils/playState'
import { findRollGuideEntry } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { Pick } from '../../../../core/ui/choice/Pick'
import { HelpButton } from '../../../../core/ui/navigation/HelpButton'
import { useDisclosure } from '../../../../core/ui/navigation/useDisclosure'
import { BAG_SECTION_ID } from '../gear/BagSection'
import { FavoriteStar } from '../lines/FavoriteStar'
import { rollButtonLabel } from '../playFormat'
import type { PlayTabProps } from '../usePlayView'
import { describeActionCost, TIMING_LABEL } from './actionView'
import { RollNumber } from './RollNumber'

/**
 * Os atalhos para onde a ação leva: a jogada (Esconder → Furtividade, que abre a receita), a aba
 * Magia (Conjurar uma Magia) e a Bolsa (Usar um Objeto). As linhas de ataque ficam em Atacar.
 */
function ActionLinks({ action, view }: { action: SheetAction; view: PlayTabProps }) {
  const links = (action.links ?? []).flatMap(link => {
    if (link === 'spellbook') {
      return [<LinkButton key={link} onClick={() => view.openTab('magic')}>Abrir a aba Magia</LinkButton>]
    }
    if (link === 'bag') {
      return [<LinkButton key={link} onClick={() => view.openTab('status', BAG_SECTION_ID)}>Abrir a Bolsa</LinkButton>]
    }
    const entry = findRollGuideEntry(view.guide, link)
    if (!entry) return []
    return [(
      <LinkButton key={link} onClick={() => view.openRecipe(entry)} aria-label={rollButtonLabel(entry)}>
        {/* Um só item na linha do botão: os espaços entre o nome, o número e a marca ficam. */}
        <span>
          {entry.label} <span className="tabular-nums lining-nums">
            <RollNumber entry={entry} />
          </span>
        </span>
      </LinkButton>
    )]
  })
  if (links.length === 0) return null
  return <div className="flex flex-wrap items-center gap-x-5">{links}</div>
}

export interface ActionRowProps {
  action: SheetAction
  view: PlayTabProps
  /** A ação some da lista depois de usada (entrar em fúria, Esquivar, Levantar-se): o foco vai ao título de quem a mostra. */
  onGone: () => void
  /** Dentro de Atacar (o agarrão), o título fica um nível abaixo. */
  level?: 3 | 4
  /** O momento ao lado do custo também nas ações, reações e ações bônus: nos Favoritos, que não têm grupo. */
  showTiming?: boolean
  'data-testid'?: string
  /** O que vem dentro da ação: as linhas de ataque e o agarrão, em Atacar. */
  children?: ReactNode
}

/**
 * Uma ação na lista (um `li`): o nome e quem a dá; ao lado, o "Usar", o "?" e a estrela; embaixo, o
 * gatilho da reação, o custo com o saldo, o texto que o "?" abre (com a página), a escolha de quem
 * liga um efeito com opção (o Frenesi) e os atalhos.
 *
 * O "Usar" roda a ação (`performAction`): gasta, aplica e marca o turno num passo só do desfazer.
 * Recusado (sem usos, sem poder agir), o aviso do pé diz por quê e o foco fica nele. A ação que some
 * da lista depois de usada leva o foco ao título de quem a mostra (`onGone`).
 */
export function ActionRow({ action, view, onGone, level = 3, showTiming = false, 'data-testid': testId, children }: ActionRowProps) {
  const Title = level === 4 ? 'h4' : 'h3'
  const { state, sheet, run } = view
  const help = useDisclosure()
  const [option, setOption] = useState<string | null>(null)
  const group = getActionGroup(action.timing)
  // As escolhas de quem liga um efeito com opção (o Frenesi, ao entrar em fúria).
  const turnsOn = (action.outcomes ?? []).flatMap(o => (o.kind === 'toggleOn' ? [o.toggle] : []))
  const options = sheet.toggles.filter(t => turnsOn.includes(t.id)).flatMap(t => t.options)
  const meta = [...(showTiming || group === 'other' ? [TIMING_LABEL[action.timing]] : []), ...describeActionCost(action, state, sheet)]
  const usesAttacks = action.links?.includes('attacks') && group !== 'action'

  function use() {
    const result = flushSync(() => run((st, sh) => performAction(st, sh, action.id, { now: Date.now(), ...(option ? { option } : {}) })))
    if (!result || result.notices.some(n => n.kind === 'refused')) return
    setOption(null)
    if (!getTurnActions(result.state, sheet).some(a => a.id === action.id)) onGone()
  }

  return (
    <li data-testid={testId} className="grid gap-1 border-b border-line py-1.5 last:border-b-0">
      <div className="flex items-start gap-1">
        {/* O nome no meio da altura dos botões (44 px), na primeira linha. */}
        <div className="min-w-0 flex-1 pt-2.5">
          <Title className="font-sans text-body font-semibold text-ink">{action.name}</Title>
          {!action.standard && action.source !== action.name && <p className="text-meta text-ink-faint">{action.source}</p>}
        </div>
        {hasUse(action) && (
          <Button onClick={use} aria-label={`Usar: ${action.name}`}>
            Usar
          </Button>
        )}
        <HelpButton label={`O que é: ${action.name}`} {...help.button} />
        <FavoriteStar id={actionFavoriteId(action.id)} name={action.name} />
      </div>
      {action.trigger && <p className="text-small text-ink-muted">Quando {action.trigger}.</p>}
      {meta.length > 0 && <p className="text-meta text-ink-faint">{meta.join(' · ')}</p>}
      {usesAttacks && <p className="text-meta text-ink-faint">Os números do ataque estão em Atacar.</p>}
      <p {...help.panel} className="whitespace-pre-line text-small text-ink">
        {action.description} (pág. {action.page})
      </p>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {options.map(o => (
            <Pick key={o.id} kind="checkbox" checked={option === o.id} onToggle={() => setOption(current => (current === o.id ? null : o.id))}>
              {o.label}{o.onEnd?.exhaustion ? ' (ao terminar, +1 nível de exaustão)' : ''}
            </Pick>
          ))}
        </div>
      )}
      <ActionLinks action={action} view={view} />
      {children}
    </li>
  )
}
