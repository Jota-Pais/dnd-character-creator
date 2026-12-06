import { describe, it, expect } from 'vitest'
import { describeMissing, getCreatorView, type CreatorModel, type CreatorPendingItem } from '../creatorView'

/**
 * Um sistema de mentira, para a vista comum sem regra de RPG: a ficha diz o que falta em cada etapa
 * e se a etapa "Magia" aparece. A integração com cada sistema tem os testes dele
 * (`systems/<sistema>/creator/__tests__`).
 */
type Step = 'name' | 'kind' | 'magic' | 'gear' | 'review'
type Draft = { missing: Partial<Record<Step, string[]>>; magic: boolean; started: Step[] }

const MODEL: CreatorModel<Step, Draft> = {
  steps: ['name', 'kind', 'magic', 'gear', 'review'],
  labels: { name: 'Nome', kind: 'Tipo', magic: 'Magia', gear: 'Equipamento', review: 'Revisão' },
  review: 'review',
  toStep: stored => (['name', 'kind', 'magic', 'gear', 'review'].includes(stored) ? (stored as Step) : 'name'),
  getPending: draft => MODEL.steps.flatMap(step => (draft.missing[step] ?? []).map((text): CreatorPendingItem<Step> => ({ step, text }))),
  getSteps: (draft, pending) => MODEL.steps.filter(step => step !== 'magic' || draft.magic || pending.some(p => p.step === 'magic')),
  isDone: (draft, step, pending) => draft.started.includes(step) && !pending.some(p => p.step === step),
}

const draft = (over: Partial<Draft> = {}): Draft => ({ missing: {}, magic: false, started: ['name', 'kind', 'magic', 'gear'], ...over })

describe('a vista comum da casca do criador', () => {
  it('a etapa aberta, a posição entre as que aparecem e a lista com o estado de cada uma', () => {
    const view = getCreatorView(MODEL, draft({ missing: { kind: ['Escolher o tipo'] }, started: ['name'] }), 'name', false)
    expect(view.steps).toEqual(['name', 'kind', 'gear', 'review'])
    expect(view).toMatchObject({ step: 'name', stepName: 'Nome', stepNumber: 1, stepCount: 4, done: 1, total: 3, review: 'review' })
    expect(view.items).toEqual([
      { id: 'name', name: 'Nome', state: 'current' },
      { id: 'kind', name: 'Tipo', state: 'pending', missing: 1 },
      { id: 'gear', name: 'Equipamento', state: 'todo' },
      { id: 'review', name: 'Revisão' },
    ])
    expect(view).toMatchObject({ previous: null, next: 'kind', footerBack: null, missingCount: 1 })
  })

  it('a etapa que deixou de aparecer dá lugar à seguinte, e a desconhecida abre no começo', () => {
    expect(getCreatorView(MODEL, draft(), 'magic', false).step).toBe('gear')
    expect(getCreatorView(MODEL, draft({ magic: true }), 'magic', false).step).toBe('magic')
    expect(getCreatorView(MODEL, draft(), 'qualquer', false).step).toBe('name')
  })

  it('a etapa com pendência nunca some, e o botão de ouro abre o que falta nela', () => {
    const view = getCreatorView(MODEL, draft({ missing: { magic: ['Escolher a magia', 'Trocar o feitiço'] } }), 'magic', false)
    expect(view.steps).toContain('magic')
    expect(view.pending).toEqual(['Escolher a magia', 'Trocar o feitiço'])
    expect(view.footerPending).toBe('escolher a magia')
    expect(view.primary).toEqual({ kind: 'pending' })
    expect(view.primaryLabel).toBe('Continuar')
  })

  it('sem pendência na etapa, o "Continuar" avança à vizinha que aparece', () => {
    const view = getCreatorView(MODEL, draft(), 'kind', false)
    expect(view.primary).toEqual({ kind: 'step', step: 'gear' })
    expect(view.footerBack).toBe('name')
    expect(view.footerPending).toBeUndefined()
  })

  it('na Revisão, conclui sem pendência; com pendência em outra etapa, diz quanto falta', () => {
    const complete = getCreatorView(MODEL, draft(), 'review', false)
    expect(complete).toMatchObject({ isLast: true, done: 3, total: 3, primaryLabel: 'Concluir ficha', primary: { kind: 'conclude' } })
    const blocked = getCreatorView(MODEL, draft({ missing: { name: ['Dar um nome'], gear: ['Tirar itens'] } }), 'review', false)
    expect(blocked.primary).toEqual({ kind: 'blocked', missing: 2 })
    expect(blocked.footerPending).toBeUndefined()
    expect(describeMissing(1)).toBe('Falta resolver 1 coisa antes de concluir.')
    expect(describeMissing(2)).toBe('Falta resolver 2 coisas antes de concluir.')
  })

  it('a pendência da própria Revisão abre a folha, sem o "Falta:" no rodapé', () => {
    const view = getCreatorView(MODEL, draft({ missing: { review: ['Ajustar as classes'] } }), 'review', false)
    expect(view.primary).toEqual({ kind: 'pending' })
    expect(view.footerPending).toBeUndefined()
  })

  it('quem veio do "Alterar" volta à Revisão, mesmo com pendência; na Revisão, ela conclui', () => {
    const view = getCreatorView(MODEL, draft({ missing: { kind: ['Escolher o tipo'] } }), 'kind', true)
    expect(view).toMatchObject({ returnToReview: true, primaryLabel: 'Voltar à Revisão', footerBack: 'review' })
    expect(view.primary).toEqual({ kind: 'step', step: 'review' })
    const review = getCreatorView(MODEL, draft(), 'review', true)
    expect(review).toMatchObject({ returnToReview: false, primaryLabel: 'Concluir ficha' })
  })
})
