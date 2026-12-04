import { describe, it, expect } from 'vitest'
import { EMPTY_DRAFT, type CharacterDraft } from '@rpg/rules/systems/dnd5e/types/character'
import { COMPLETE_DRAFT } from '@rpg/rules/test/fixtures'
import { describeMissing, getCreatorView } from '../useCreatorView'

const draft = (over: Partial<CharacterDraft>): CharacterDraft => ({ ...structuredClone(COMPLETE_DRAFT), ...over })
const empty = () => structuredClone(EMPTY_DRAFT)

/** Mago 3 / Guerreiro 1 sem FOR 13 nem DES 13: o pré-requisito de multiclasse (p. 163) é da Revisão. */
const wizardFighter = draft({
  class: 'wizard',
  level: 3,
  classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['arcana', 'history'], subclass: 'evocation' },
  spellChoices: {
    cantrips: ['fire-bolt', 'light', 'mage-hand'],
    spells: ['sleep', 'shield', 'magic-missile', 'burning-hands', 'fog-cloud', 'charm-person', 'detect-magic', 'identify'],
  },
  abilityScores: { STR: 8, DEX: 12, CON: 10, INT: 15, WIS: 10, CHA: 10 },
  additionalClasses: [{
    classId: 'fighter',
    level: 1,
    classChoices: { ...EMPTY_DRAFT.classChoices, fightingStyle: 'defense' },
    spellChoices: { cantrips: [], spells: [] },
    asiChoices: [],
    hpRolls: [],
  }],
  multiclass: true,
})

describe('a vista da casca do criador', () => {
  it('ficha em branco: o nome primeiro, sem Magias, nada feito, e o rodapé diz a primeira pendência', () => {
    const view = getCreatorView(empty(), 'name', false)
    expect(view.steps).toEqual(['name', 'class', 'race', 'background', 'abilities', 'proficiencies', 'equipment', 'review'])
    expect(view).toMatchObject({ step: 'name', stepName: 'Nome e nível', stepNumber: 1, stepCount: 8, done: 0, total: 7 })
    expect(view.pending).toEqual(['Dar um nome ao personagem'])
    expect(view.footerPending).toBe('dar um nome ao personagem')
    expect(view.primaryLabel).toBe('Continuar')
    expect(view.primary).toEqual({ kind: 'pending' })
    expect(view).toMatchObject({ previous: null, next: 'class', footerBack: null })
    expect(view.items[0]).toEqual({ id: 'name', name: 'Nome e nível', state: 'current' })
    expect(view.items.find(item => item.id === 'class')).toEqual({ id: 'class', name: 'Classe', state: 'pending', missing: 1 })
    // Perícias não tem pendência antes da classe e do antecedente, e também não está feita.
    expect(view.items.find(item => item.id === 'proficiencies')).toEqual({ id: 'proficiencies', name: 'Perícias e idiomas', state: 'todo' })
    expect(view.items.find(item => item.id === 'review')).toEqual({ id: 'review', name: 'Revisão' })
  })

  it('a etapa guardada antes da troca: os Aprimoramentos abrem em Atributos, e a desconhecida no começo', () => {
    expect(getCreatorView(COMPLETE_DRAFT, 'improvements', false).step).toBe('abilities')
    expect(getCreatorView(COMPLETE_DRAFT, 'etapa-que-nao-existe', false).step).toBe('name')
  })

  it('Magias que deixou de aparecer (a classe trocada) dá lugar à etapa seguinte', () => {
    const view = getCreatorView(COMPLETE_DRAFT, 'spells', false)
    expect(view.steps).not.toContain('spells')
    expect(view.step).toBe('equipment')
  })

  it('quem conjura vê Magias, e ela conta na posição', () => {
    const paladin = draft({
      class: 'paladin',
      level: 2,
      classChoices: { ...EMPTY_DRAFT.classChoices, skills: ['insight', 'religion'] },
      spellChoices: { cantrips: [], spells: ['bless'] },
    })
    const view = getCreatorView(paladin, 'equipment', false)
    expect(view.steps).toContain('spells')
    expect(view).toMatchObject({ stepNumber: 8, stepCount: 9, previous: 'spells', total: 8 })
  })

  it('etapa sem pendência: o "Continuar" avança e o "Voltar" do rodapé vai à anterior', () => {
    const view = getCreatorView(COMPLETE_DRAFT, 'race', false)
    expect(view.primary).toEqual({ kind: 'step', step: 'background' })
    expect(view.primaryLabel).toBe('Continuar')
    expect(view.footerBack).toBe('class')
    expect(view.footerPending).toBeUndefined()
  })

  it('ficha completa na Revisão: tudo feito, e o botão de ouro conclui', () => {
    const view = getCreatorView(COMPLETE_DRAFT, 'review', false)
    expect(view).toMatchObject({ isLast: true, stepNumber: 8, stepCount: 8, done: 7, total: 7, missingCount: 0 })
    expect(view.primaryLabel).toBe('Concluir ficha')
    expect(view.primary).toEqual({ kind: 'conclude' })
    expect(view.items.filter(item => item.id !== 'review').every(item => item.state === 'done')).toBe(true)
    expect(view.items.at(-1)).toEqual({ id: 'review', name: 'Revisão', state: 'current' })
  })

  it('na Revisão, o que falta em outra etapa não abre a folha: o botão diz quanto falta', () => {
    const view = getCreatorView(draft({ name: '  ' }), 'review', false)
    expect(view.pending).toEqual([])
    expect(view.primary).toEqual({ kind: 'blocked', missing: 1 })
    expect(view.items.find(item => item.id === 'name')).toEqual({ id: 'name', name: 'Nome e nível', state: 'pending', missing: 1 })
    expect(describeMissing(1)).toBe('Falta resolver 1 coisa antes de concluir.')
    expect(describeMissing(3)).toBe('Falta resolver 3 coisas antes de concluir.')
  })

  it('o pré-requisito de multiclasse é da Revisão: abre a folha, sem o "Falta:" no rodapé', () => {
    const view = getCreatorView(wizardFighter, 'review', false)
    expect(view.pending).toEqual(['Ajustar os atributos ou as classes: Guerreiro exige FOR 13 ou DES 13 para multiclassar (p. 163)'])
    expect(view.footerPending).toBeUndefined()
    expect(view.primary).toEqual({ kind: 'pending' })
  })

  it('quem veio do "Alterar" volta à Revisão, mesmo com pendência na etapa', () => {
    const view = getCreatorView(draft({ name: '' }), 'name', true)
    expect(view.returnToReview).toBe(true)
    expect(view.primaryLabel).toBe('Voltar à Revisão')
    expect(view.primary).toEqual({ kind: 'step', step: 'review' })
    expect(view.footerBack).toBe('review')
    // Na própria Revisão, não há para onde voltar: ela conclui.
    const review = getCreatorView(COMPLETE_DRAFT, 'review', true)
    expect(review.returnToReview).toBe(false)
    expect(review.primaryLabel).toBe('Concluir ficha')
  })
})
