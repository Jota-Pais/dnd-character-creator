import { EMPTY_DRAFT } from '@rpg/rules/systems/ordem/types/character'
import { getCreatorMissingSteps } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { getOrigin } from '@rpg/rules/systems/ordem/utils/originUtils'
import { getOrdemClass } from '@rpg/rules/systems/ordem/utils/classUtils'
import { lazyScreen } from '../../core/utils/lazyScreen'
import type { IRpgSystem } from '../system'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'

export const ordemSystem: IRpgSystem = {
  id: 'ordem',
  name: 'Ordem Paranormal',
  appearance: {
    emblem: 'sigil',
    line: 'Investigação e horror paranormal, com as regras do livro de Ordem.',
  },
  getEmptyDraft: () => ({ ...EMPTY_DRAFT }),
  // A ficha imprimível desce sob demanda, num pedaço à parte do criador (core/utils/lazyScreen.ts).
  PrintableSheet: lazyScreen(() => import('./print/PrintableSheet').then(m => m.PrintableSheet)),
  // "Militar · Combatente · NEX 5%"; sem escolha nenhuma, fica só o NEX.
  formatSummary: (draft: unknown) => {
    const d = draft as OrdemCharacterDraft
    const origin = d.origin ? getOrigin(d.origin)?.name : undefined
    const cls = d.class ? getOrdemClass(d.class)?.name : undefined
    return [origin, cls, `NEX ${d.nex}%`].filter(Boolean).join(' · ')
  },
  getGalleryFacets: (draft: unknown) => {
    const d = draft as OrdemCharacterDraft
    return {
      levelLabel: 'NEX',
      levelValue: `${d.nex}%`,
      levelSort: d.nex,
      classValue: (d.class ? getOrdemClass(d.class)?.name : null) ?? null,
      originLabel: 'Origem',
      originValue: (d.origin ? getOrigin(d.origin)?.name : null) ?? null,
      // As etapas do criador com pendência: o número que a lista de etapas dele mostra.
      missingCount: getCreatorMissingSteps(d).length,
    }
  },
  // O criador do Ordem desce sob demanda (core/utils/lazyScreen.ts): a galeria, que abre o app, só
  // precisa do que está acima (as facetas, o nome), e a regra do Ordem que elas usam fica com ela.
  Component: lazyScreen(() => import('./OrdemApp').then(m => m.OrdemApp)),
}
