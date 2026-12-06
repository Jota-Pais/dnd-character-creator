import { EMPTY_DRAFT } from '@rpg/rules/systems/dnd5e/types/character';
import { canPlayDraft } from '@rpg/rules/systems/dnd5e/utils/draftValidation';
import { getCreatorMissingSteps } from '@rpg/rules/systems/dnd5e/utils/creatorSteps';
import { lazyScreen } from '../../core/utils/lazyScreen';
import { useCharacterStore } from './stores/characterStore';
import { getRace, getSubrace } from '@rpg/rules/systems/dnd5e/utils/raceUtils';
import { getClass } from '@rpg/rules/systems/dnd5e/utils/classUtils';
import type { IRpgSystem } from '../system';
import type { CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character';

export const dnd5eSystem: IRpgSystem = {
  id: 'dnd5e',
  name: 'D&D 5e',
  appearance: {
    emblem: 'd20',
    line: 'Fantasia medieval, com as regras do Livro do Jogador de 2014.',
  },
  getEmptyDraft: () => ({ ...EMPTY_DRAFT }),
  // A ficha imprimível desce sob demanda (core/utils/lazyScreen.ts), com o que só ela usa.
  PrintableSheet: lazyScreen(() => import('./print/PrintableSheet').then(m => m.PrintableSheet)),
  // "Humano · Guerreiro · nível 1"; a multiclasse junta as classes ("Guerreiro/Ladino"), e sem
  // escolha nenhuma fica só o nível.
  formatSummary: (draft: unknown) => {
    const d = draft as CharacterDraft;
    const level = d.level ?? 1;
    const race = d.race ? getRace(d.race)?.name : undefined;
    const classes = [d.class, ...(d.additionalClasses ?? []).map(c => c.classId)]
      .map(id => (id ? getClass(id)?.name : undefined))
      .filter(Boolean)
      .join('/');
    const chosen = [race, classes].filter(Boolean);
    return chosen.length > 0 ? [...chosen, `nível ${level}`].join(' · ') : `Nível ${level}`;
  },
  getGalleryFacets: (draft: unknown) => {
    const d = draft as CharacterDraft;
    const race = d.race ? getRace(d.race) : undefined;
    const subrace = race && d.subrace ? getSubrace(race, d.subrace) : undefined;
    const level = d.level ?? 1;
    return {
      levelLabel: 'Nível',
      levelValue: `${level}`,
      levelSort: level,
      // Só a classe primária: agrupar por "Guerreiro/Ladino" espalharia a multiclasse
      // em grupos de um item cada (a linha da ficha já mostra a combinação completa).
      classValue: (d.class ? getClass(d.class)?.name : null) ?? null,
      originLabel: 'Raça',
      originValue: subrace?.name ?? race?.name ?? null,
      // As etapas do criador com pendência: o número que a lista de etapas dele mostra.
      missingCount: getCreatorMissingSteps(d).length,
    };
  },
  // O modo de jogo (ficha viva): só ficha sem etapa pendente; o estado de jogo fica no playStore.
  play: {
    canPlay: (draft: unknown) => canPlayDraft(draft as CharacterDraft),
    startPlay: (characterId: string) => useCharacterStore.getState().playCharacter(characterId),
  },
  // O criador e o jogo descem sob demanda, como o Ordem (core/utils/lazyScreen.ts): a galeria abre
  // sem eles, e eles descem logo depois da abertura (docs/app-instalavel.md, seção 5).
  Component: lazyScreen(() => import('./Dnd5eApp').then(m => m.Dnd5eApp)),
};
