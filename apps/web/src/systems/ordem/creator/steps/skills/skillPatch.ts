import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'

/**
 * Onde a escolha de um grupo se grava: cada uma continua no campo do draft que já a guardava (decisão
 * do dono de 2026-12-06); muda só a etapa que a mostra.
 * - `origin`: as 2 perícias da origem Amnésico (`originGmSkillChoices`);
 * - `group`: a perícia de um grupo da classe (`classChoiceGroupPicks[index]`);
 * - `groupPicks`: os grupos inteiros, para tirar o que passou dos grupos da classe;
 * - `free`: as perícias livres da classe (`classFreeSkillChoices`);
 * - `expert`: as perícias do Perito (`expertSkillChoices`);
 * - `grade`: as perícias de um Grau de Treinamento (`skillGradeChoices[index]`);
 * - `power`: as perícias de um Treinamento em Perícia (`powerParams[key]`).
 */
export type SkillPatch =
  | { to: 'origin'; skills: string[] }
  | { to: 'group'; index: number; skill: string }
  | { to: 'groupPicks'; picks: (string | null)[] }
  | { to: 'free'; skills: string[] }
  | { to: 'expert'; skills: string[] }
  | { to: 'grade'; index: number; skills: string[] }
  | { to: 'power'; key: string; skills: string[] }

/** A lista com a posição trocada (o buraco de uma lista esparsa vira `null`, como no arquivo). */
export function replaceAt<T>(list: readonly (T | null | undefined)[], index: number, value: T | null): (T | null)[] {
  const next: (T | null)[] = Array.from({ length: Math.max(list.length, index + 1) }, (_, i) => list[i] ?? null)
  next[index] = value
  return next
}

/**
 * A ficha com a escolha gravada, sem o store: o que o setter faria. A Ajuda pergunta ao motor o grau
 * que a perícia teria com a escolha (`getSkillGrade`) sobre esta ficha.
 */
export function patchDraft(draft: OrdemCharacterDraft, patch: SkillPatch): OrdemCharacterDraft {
  switch (patch.to) {
    case 'origin':
      return { ...draft, originGmSkillChoices: patch.skills }
    case 'group': {
      // Como o `setChoiceGroupPick`: só a posição do grupo muda.
      const picks = [...draft.classChoiceGroupPicks]
      picks[patch.index] = patch.skill
      return { ...draft, classChoiceGroupPicks: picks }
    }
    case 'groupPicks':
      return { ...draft, classChoiceGroupPicks: patch.picks }
    case 'free':
      return { ...draft, classFreeSkillChoices: patch.skills }
    case 'expert':
      return { ...draft, expertSkillChoices: patch.skills }
    case 'grade': {
      // Como o `setSkillGradeChoice`: só a posição do grau muda.
      const choices = [...draft.skillGradeChoices]
      choices[patch.index] = patch.skills
      return { ...draft, skillGradeChoices: choices }
    }
    case 'power':
      return { ...draft, powerParams: { ...draft.powerParams, [patch.key]: patch.skills } }
  }
}
