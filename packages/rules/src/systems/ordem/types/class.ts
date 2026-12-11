export type OrdemClassId = 'combatant' | 'specialist' | 'occultist'

export type SkillChoiceGroup = {
  count: number
  from: string[]
}

/**
 * Um degrau da habilidade de classe numa linha das Tabelas 1.3 a 1.5 (p. 25, 29 e 33): "Ataque
 * especial (3 PE, +10)" no NEX 25%. `name` é o nome da habilidade, e `value`, o que a tabela põe
 * entre parênteses.
 */
export type ClassAbilityStep = {
  nex: number
  name: string
  value: string
}

export type OrdemClass = {
  id: OrdemClassId
  name: string
  description: string
  hp: {
    initialFlat: number
    perNexFlat: number
  }
  pe: {
    initialFlat: number
    perNexFlat: number
  }
  sanity: {
    initialFlat: number
    perNex: number
  }
  skills: {
    fixed: string[]
    choiceGroups: SkillChoiceGroup[]
    freeChoiceBase: number
  }
  weaponProficiencies: ('simple' | 'tactical' | 'heavy')[]
  armorProficiencies: ('light' | 'heavy')[]
  /** Habilidade da classe, com a descrição do livro (que já inclui os patamares por NEX). */
  classAbility: {
    name: string
    description: string
    /** Os degraus por NEX, como as Tabelas 1.3 a 1.5 os escrevem (M26 da sexta auditoria). */
    steps: ClassAbilityStep[]
  }
  /** Base da fórmula do Grau de Treinamento (NEX 35%/70%): quantidade = skillGradeCount + Intelecto. */
  skillGradeCount: number
}
