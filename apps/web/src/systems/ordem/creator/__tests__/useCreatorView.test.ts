import { describe, it, expect } from 'vitest'
import { completeDraft, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { getCreatorView } from '../useCreatorView'

describe('a vista da casca do criador do Ordem', () => {
  it('ficha em branco: o nome primeiro, só as etapas que se aplicam, nada feito, e o rodapé diz a primeira pendência', () => {
    const view = getCreatorView(ordemDraft(), 'name', false)
    expect(view.steps).toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'equipment', 'review'])
    expect(view).toMatchObject({ step: 'name', stepName: 'Nome e NEX', stepNumber: 1, stepCount: 7, done: 0, total: 6 })
    expect(view.pending).toEqual(['Dar um nome ao personagem'])
    expect(view.footerPending).toBe('dar um nome ao personagem')
    expect(view).toMatchObject({ primaryLabel: 'Continuar', primary: { kind: 'pending' }, previous: null, next: 'attributes', footerBack: null })
    expect(view.items.find(item => item.id === 'attributes')).toEqual({ id: 'attributes', name: 'Atributos', state: 'pending', missing: 1 })
    // Perícias não tem pendência antes da classe e da origem, e também não está feita.
    expect(view.items.find(item => item.id === 'skills')).toEqual({ id: 'skills', name: 'Perícias', state: 'todo' })
    expect(view.items.find(item => item.id === 'review')).toEqual({ id: 'review', name: 'Revisão' })
  })

  it('as etapas condicionais: a Trilha desde o NEX 10%, os Poderes paranormais no 50% e os Rituais do Ocultista', () => {
    expect(getCreatorView(completeDraft({ class: 'combatant', nex: 10 }), 'name', false).steps)
      .toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'progression', 'equipment', 'review'])
    const occultist = getCreatorView(completeDraft({ class: 'occultist', nex: 55 }), 'rituals', false)
    expect(occultist.steps).toEqual(['name', 'attributes', 'origin', 'class', 'skills', 'progression', 'paranormal', 'rituals', 'equipment', 'review'])
    expect(occultist).toMatchObject({ step: 'rituals', stepName: 'Rituais', stepNumber: 8, stepCount: 10, done: 9, total: 9 })
  })

  it('a etapa que deixou de aparecer (o NEX baixado) dá lugar à seguinte, e a desconhecida abre no começo', () => {
    const view = getCreatorView(completeDraft({ class: 'combatant', nex: 5 }), 'progression', false)
    expect(view.steps).not.toContain('progression')
    expect(view.step).toBe('equipment')
    expect(getCreatorView(ordemDraft(), 'etapa-que-nao-existe', false).step).toBe('name')
  })

  it('a Revisão conclui a ficha completa e, com pendência, diz quantas etapas faltam', () => {
    const done = getCreatorView(completeDraft({ class: 'specialist', nex: 35 }), 'review', false)
    expect(done).toMatchObject({ isLast: true, primaryLabel: 'Concluir ficha', primary: { kind: 'conclude' } })

    const blank = getCreatorView(ordemDraft(), 'review', false)
    expect(blank.primary).toEqual({ kind: 'blocked', missing: 4 })
  })

  it('o "Alterar" da Revisão: o botão de ouro volta a ela', () => {
    const view = getCreatorView(completeDraft({ class: 'combatant', nex: 35 }), 'origin', true)
    expect(view).toMatchObject({ returnToReview: true, primary: { kind: 'step', step: 'review' } })
  })
})
