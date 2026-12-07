import { useMemo } from 'react'
import { getCasterSpellGuides } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { Callout } from '../../../../core/ui/content/Callout'
import { EmptyState } from '../../../../core/ui/content/EmptyState'
import { Note } from '../../../../core/ui/content/Note'
import type { PlayTabProps } from '../usePlayView'
import { CasterSection } from './CasterSection'
import { SpellSlots } from './SpellSlots'

/**
 * Aba "Magia", o grimório (Fase 2, onda `grimorio`; decisão de 2026-10-30; no padrão Grimório desde a
 * C6): os espaços do pool e os de Magia de Pacto, como bolinhas; as magias por conjuração
 * (`PlaySheet.spellbook`: cada classe, cada talento que ensina magias, a raça e o truque da
 * subclasse) e nível, com a CD e o ataque da conjuração, a pista de cada uma, o que rolar, a estrela
 * dos Favoritos e o "Conjurar", que abre a folha (`SpellCastSheet`) e gasta pelo `castSpell` —
 * nenhum gasto de espaço é feito aqui; as bolinhas são o toque que corrige.
 *
 * O que impede conjurar agora (em fúria, a armadura sem proficiência, sem poder falar) vem numa faixa
 * no topo; a restrição condicional da ficha (a Fúria, desligada), numa nota. O texto inteiro de cada
 * magia fica na aba Regras; os recursos da ficha, na aba Estado.
 *
 * Do md para cima, duas colunas: os espaços ao lado das conjurações.
 */
export function MagicTab(view: PlayTabProps) {
  const { draft, state, sheet, guide } = view
  // O que rolar em cada magia, pelo guia que a tela já montou, por conjuração e magia.
  const spellGuides = useMemo(
    () => new Map(getCasterSpellGuides(draft, state, guide, sheet.spellbook)
      .map(c => [c.casterKey, new Map(c.guides.map(g => [g.ref.spellId, g]))])),
    [draft, state, guide, sheet.spellbook],
  )
  const hasSlots = sheet.spellSlots.some(max => max > 0) || (sheet.pactSlots?.slots ?? 0) > 0
  // As conjurações com CD e ataque (o guia de rolagens), cada uma com a lista dela: as classes, os
  // talentos, a raça e o truque da subclasse (desde 2026-10-31, toda lista do grimório tem a sua).
  const casters = guide.spellcasting.map(sc => ({ sc, list: sheet.spellbook.find(l => l.key === sc.key) ?? null }))

  if (!hasSlots && casters.length === 0) return <EmptyState>Sem magias nesta ficha.</EmptyState>

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
      {guide.notes.length > 0 && <Callout title="Em vigor agora" items={guide.notes} className="md:col-span-2" />}
      {/* Condicional (em fúria, pág. 48): vale para toda conjuração, e a ficha não sabe se você está
          em fúria — por isso não vai à faixa do topo, que é só o que está em vigor. */}
      {guide.castingRestrictions.length > 0 && (
        <div className="grid gap-1.5 md:col-span-2">
          {guide.castingRestrictions.map(r => (
            <Note key={r}>{r}</Note>
          ))}
        </div>
      )}
      {hasSlots && <SpellSlots view={view} />}
      {casters.length > 0 && (
        <div className={hasSlots ? 'grid gap-6' : 'grid gap-6 md:col-span-2'}>
          {casters.map(({ sc, list }, index) => (
            <CasterSection key={sc.key} sc={sc} list={list} guides={spellGuides.get(sc.key)} view={view} explain={index === 0} />
          ))}
          <p className="font-sans text-meta text-ink-faint">O texto inteiro de cada magia está na aba Regras.</p>
        </div>
      )}
    </div>
  )
}
