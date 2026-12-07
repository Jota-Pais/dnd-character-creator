import { useId, useLayoutEffect, useRef } from 'react'
import type { SheetToggle } from '@rpg/rules/systems/dnd5e/types/session'
import { describeToggleEffects, resolveActiveEffects } from '@rpg/rules/systems/dnd5e/utils/activeEffects'
import { getPlaySpeed } from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { CardButton } from '../../../../core/ui/actions/CardButton'
import { ChoiceGroup } from '../../../../core/ui/choice/ChoiceGroup'
import { Note } from '../../../../core/ui/content/Note'
import { SearchField } from '../../../../core/ui/fields/SearchField'
import { LiveRegion } from '../../../../core/ui/layers/LiveRegion'
import { describeSpellBrief, getReceivableToggles } from './effectToggles'
import type { ReceivedEffectFlow } from './useReceivedEffect'
import type { PlayView } from '../usePlayView'

/** O nome para a busca: sem acento e sem diferença de maiúscula ("bencao" acha a Bênção). */
const searchable = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/**
 * A lista: o catálogo das magias que se marcam em você (a Bênção de um aliado, a sua Armadura
 * Arcana), com a busca pelo nome. As de alcance Pessoal só aparecem para quem as conhece
 * (`getCatalogToggles`), e a já ligada fica sem botão. A região viva existe antes do aviso: o nada
 * achado e a recusa do toque que marca (o Auxílio Divino de quem está Atordoado) saem nela.
 */
function ReceivedEffectList({ view, flow }: { view: PlayView; flow: ReceivedEffectFlow }) {
  const items = useRef<Record<string, HTMLButtonElement | null>>({})
  const found = getReceivableToggles(view.sheet).filter(t => searchable(t.source).includes(searchable(flow.query.trim())))
  const returnTo = flow.returnTo

  // De volta do detalhe, o foco vai à magia de antes, e não ao título da folha.
  useLayoutEffect(() => {
    if (returnTo) items.current[returnTo]?.focus()
  }, [returnTo])

  return (
    <div className="grid gap-3">
      <p className="text-small text-ink-muted">
        Toque na magia que está em você, e os números da ficha já mudam. Quem conjurou mantém a concentração: se você
        conhece a magia, a folha pergunta antes quem foi. As de alcance Pessoal só aparecem para quem as conhece.
      </p>
      <SearchField label="Buscar a magia pelo nome" value={flow.query} onValueChange={flow.setQuery} placeholder="Ex.: Bênção" />
      <LiveRegion turn={flow.refusal?.turn} className="text-small text-ink-muted">
        {found.length === 0
          ? 'Nenhuma magia do catálogo com esse nome.'
          : flow.refusal && <span className="text-danger">{flow.refusal.text}</span>}
      </LiveRegion>
      <ul className="grid gap-2">
        {found.map(t => (
          <li key={t.id}>
            {view.state.activeEffects.some(a => a.id === t.id) ? (
              <p className="flex min-h-12 items-center rounded-card border border-line px-3.5 text-body text-ink-muted">
                {t.source} · já está em você
              </p>
            ) : (
              <CardButton
                ref={el => { items.current[t.id] = el }}
                name={t.source}
                line={describeSpellBrief(t)}
                onClick={() => flow.choose(t)}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * O que a magia faz em quem a recebe, nas mesmas linhas da seção Efeitos ativos
 * (`describeToggleEffects`), como se estivesse ligada agora.
 */
function previewLines(view: PlayView, toggle: SheetToggle): string[] {
  const [resolved] = resolveActiveEffects([{ id: toggle.id, startedAt: 0 }], [toggle])
  return resolved ? describeToggleEffects(view.draft, resolved, getPlaySpeed(view.state, view.sheet), view.session) : []
}

/**
 * O detalhe, só da de concentração que a ficha conhece: o que muda e quem conjurou. Quem conjura é
 * quem mantém a concentração: a do aliado só sai à mão ("Já acabou"); a sua começa a sua
 * concentração nela e acaba junto com ela.
 */
function ReceivedEffectDetail({ view, toggle, flow }: { view: PlayView; toggle: SheetToggle; flow: ReceivedEffectFlow }) {
  const explanationId = useId()
  const lines = previewLines(view, toggle)
  const blockedBy = toggle.benefits.find(b => b.blockedBy)?.blockedBy
  return (
    <div className="grid gap-4">
      <p className="text-small text-ink-muted">{describeSpellBrief(toggle)} · pág. {toggle.page}</p>
      {lines.length > 0 && (
        <ul className="grid gap-1 text-body text-ink">
          {lines.map(line => <li key={line}>{line}</li>)}
        </ul>
      )}
      {blockedBy && <p className="text-small text-danger">Sem os benefícios: você está de {blockedBy}.</p>}
      <ChoiceGroup
        kind="radio"
        title="Quem conjurou?"
        items={[
          { value: 'other', name: 'Outra pessoa conjurou em mim', checked: !flow.castBySelf },
          { value: 'self', name: 'Eu conjurei em mim', checked: flow.castBySelf },
        ]}
        onToggle={value => flow.chooseCaster(value === 'self')}
      >
        <Note id={explanationId}>
          {flow.castBySelf
            ? `Começa a sua concentração em ${toggle.source}, e a magia acaba junto com ela. O espaço de magia se marca na aba Magia.`
            : 'Quem conjurou é quem mantém a concentração: quando ela acabar, toque em “Já acabou” na seção Efeitos ativos.'}
        </Note>
      </ChoiceGroup>
      <LiveRegion turn={flow.refusal?.turn} className="text-small text-danger">{flow.refusal?.text}</LiveRegion>
      <Button variant="primary" block aria-describedby={explanationId} onClick={() => flow.mark(toggle, flow.castBySelf)}>
        Marcar em mim
      </Button>
    </div>
  )
}

/** O passo aberto do "Recebeu uma magia?": a lista, ou o detalhe da magia que pede escolha. */
export function ReceivedEffectBody({ view, flow }: { view: PlayView; flow: ReceivedEffectFlow }) {
  return flow.toggle
    ? <ReceivedEffectDetail view={view} toggle={flow.toggle} flow={flow} />
    : <ReceivedEffectList view={view} flow={flow} />
}
