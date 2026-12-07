import { useMemo, useState } from 'react'
import { getBagItems } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { EmptyState } from '../../../../core/ui/content/EmptyState'
import { SearchField } from '../../../../core/ui/fields/SearchField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import type { PlayTabProps } from '../usePlayView'
import { getRuleReference } from './ruleReference'
import { describeFound, searchRules } from './ruleSearch'
import { RuleSectionList } from './RuleSectionList'
import { RuleSheet } from './RuleSheet'
import type { RuleEntry } from './ruleTypes'

/**
 * A aba Regras, só leitura: a busca no topo e, embaixo, as regras por tipo — o que a ficha sabe fazer
 * (as magias, as características de classe, os traços raciais, os talentos e os itens da bolsa) e as
 * regras de todo personagem (as ações em combate, as condições e o descanso). As listas e os textos
 * vêm de `getRuleReference`, montado das mesmas fontes da Revisão e da ficha imprimível; a busca
 * (`searchRules`) acha enquanto se digita, sem diferença de acento nem de maiúscula, e o toque numa
 * linha abre a regra inteira numa folha.
 *
 * O campo de busca é um campo de texto: o arrasto de lado que começa nele não troca de aba
 * (`isSwipeExempt`). A busca é da aba aberta, e trocar de aba a limpa.
 */
export function RulesTab(view: PlayTabProps) {
  const { draft, session, state, sheet } = view
  // Os itens da bolsa do jogo agora (os da ficha e os ganhos na sessão), sem os que acabaram.
  const itemIds = useMemo(() => getBagItems(state, sheet).filter(item => item.quantity > 0).map(item => item.id), [state, sheet])
  const sections = useMemo(() => getRuleReference(draft, session, itemIds), [draft, session, itemIds])
  const [query, setQuery] = useState('')
  const found = useMemo(() => searchRules(sections, query), [sections, query])
  const [open, setOpen] = useState<RuleEntry | null>(null)
  const searching = query.trim() !== ''

  return (
    <div className="grid gap-6">
      <SearchField label="Buscar regra, ação ou condição" placeholder="Ex.: agarrar, caído, descanso" value={query} onValueChange={setQuery} />
      {/* A lista muda embaixo do campo sem dizer nada: a região viva diz quantas linhas a busca achou. */}
      <LiveRegion hidden>{searching ? describeFound(found.count) : null}</LiveRegion>
      {searching && found.count === 0
        ? <EmptyState>Nada encontrado.</EmptyState>
        : <RuleSectionList sections={found.sections} onOpen={setOpen} />}
      {open && <RuleSheet entry={open} context={view} onClose={() => setOpen(null)} />}
    </div>
  )
}
