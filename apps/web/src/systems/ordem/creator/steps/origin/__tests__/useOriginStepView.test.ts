import { describe, it, expect } from 'vitest'
import { getCreatorStepPending } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { ORIGINS } from '@rpg/rules/systems/ordem/utils/originUtils'
import { corpus, ordemDraft } from '@rpg/rules/test/ordemFixtures'
import { getOriginStepView, type OriginStepView } from '../useOriginStepView'

const BALANCED = { agility: 2, strength: 1, intellect: 2, presence: 2, vigor: 2 }

const item = (view: OriginStepView, id: string) => view.catalog.items.find(entry => entry.id === id)!

describe('a vista da etapa Origem', () => {
  it('o item do "Resolver agora" existe exatamente quando o motor cobra algo da etapa, e aí a etapa mostra a lista', () => {
    for (const draft of corpus()) {
      const pending = getCreatorStepPending(draft, 'origin')
      const view = getOriginStepView(draft, false)
      expect(view.pendingTarget !== null, pending.join(' | ') || draft.name).toBe(pending.length > 0)
      if (pending.length > 0) expect(view.focus).toBeNull()
    }
  })

  it('a lista: as 26 origens, cada uma com as perícias que treina e o começo do que ela é', () => {
    const view = getOriginStepView(ordemDraft(), false)
    expect(view.catalog.items).toHaveLength(ORIGINS.length)
    expect(item(view, 'academic')).toEqual({
      id: 'academic',
      name: 'Acadêmico',
      line: 'Perícias: Ciências e Investigação',
      note: 'Pesquisador ou professor universitário cujos estudos tocaram em assuntos misteriosos e chamaram a atenção da Ordo Realitas.',
      fit: null,
    })
    expect(item(view, 'amnesiac')).toMatchObject({
      line: 'Perícias: 2 à escolha do Mestre',
      note: 'Perdeu a maior parte da memória; sabe apenas o próprio nome, ou nem isso.',
    })
    expect(view).toMatchObject({ originId: null, currentName: null, focus: null, losses: [], pendingTarget: 'catalog' })
    expect(view.catalog).toMatchObject({ help: null, unknown: null })
  })

  it('escolhida: o "Você ganha" com as perícias em texto e o poder com o nome e o texto', () => {
    const view = getOriginStepView(ordemDraft({ origin: 'academic' }), false)
    expect(view.focus).toEqual({
      name: 'Acadêmico',
      lead: 'Pesquisador ou professor universitário cujos estudos tocaram em assuntos misteriosos e chamaram a atenção da Ordo Realitas.',
      help: null,
      gains: [{ label: 'Perícias', value: 'Ciências e Investigação' }],
      features: [{ name: 'Saber é Poder', text: 'Quando faz um teste usando Intelecto, você pode gastar 2 PE para receber +5 nesse teste.' }],
      notes: [],
    })
    expect(view).toMatchObject({ currentName: 'Acadêmico', losses: [], pendingTarget: null })
  })

  it('o Amnésico: as 2 perícias do Mestre ficam para a etapa Perícias, e a troca de origem as apagaria', () => {
    const none = getOriginStepView(ordemDraft({ origin: 'amnesiac' }), false)
    expect(none.focus!.gains).toEqual([{ label: 'Perícias', value: '2 à escolha do Mestre' }])
    expect(none.focus!.notes).toEqual(['O Mestre escolhe as 2 perícias treinadas, e você as marca na etapa Perícias.'])
    expect(none.losses).toEqual([])

    const chosen = getOriginStepView(ordemDraft({ origin: 'amnesiac', originGmSkillChoices: ['stealth', 'perception'] }), false)
    expect(chosen.focus!.gains).toEqual([{ label: 'Perícias', value: '2 à escolha do Mestre: Furtividade e Percepção' }])
    expect(chosen.losses).toEqual(['as perícias à escolha do Mestre (Furtividade e Percepção)'])
  })

  it('as escolhas que a origem abre em outras etapas, e a regra do projeto para a Sanidade pela metade', () => {
    expect(getOriginStepView(ordemDraft({ origin: 'repentant-cultist' }), false).focus!.notes).toEqual([
      'Você escolhe o poder paranormal de Traços do Outro Lado na etapa Poderes paranormais.',
      'A ficha corta pela metade só a Sanidade inicial da classe; a de cada novo NEX vem inteira.',
    ])
    expect(getOriginStepView(ordemDraft({ origin: 'laborer' }), false).focus!.notes).toEqual([
      'Você escolhe a arma de Ferramenta de Trabalho na etapa Equipamento e patente.',
    ])
    // M27: o item das Ferramentas Favoritas também se escolhe no Equipamento.
    expect(getOriginStepView(ordemDraft({ origin: 'engineer' }), false).focus!.notes).toEqual([
      'Você escolhe o item de Ferramentas Favoritas na etapa Equipamento e patente.',
    ])
  })

  it('a origem que o app não conhece: a lista, com o aviso, é o item que falta', () => {
    const view = getOriginStepView(ordemDraft({ origin: 'pirata' }), false)
    expect(view).toMatchObject({ originId: 'pirata', currentName: 'pirata', focus: null, pendingTarget: 'catalog' })
    expect(view.catalog.unknown).toBe('pirata')
  })

  it('com a Ajuda: o teste das perícias de cada origem, pelos atributos da ficha', () => {
    const blank = getOriginStepView(ordemDraft(), true)
    expect(blank.catalog.help).toBe('Distribua os atributos antes, e a Ajuda mostra, ao lado de cada origem, o teste das perícias que ela treina.')
    expect(blank.catalog.items.every(entry => entry.fit === null)).toBe(true)

    const view = getOriginStepView(ordemDraft({ attributes: { ...BALANCED } }), true)
    expect(view.catalog.help).toBe(
      'Ao lado de cada origem, o teste das perícias que ela treina, com os seus atributos: um d20 por ponto do atributo da perícia e o bônus de treinada (+5), mais os bônus da ficha.',
    )
    expect(item(view, 'academic').fit).toBe('Ciências 2d20 +5 · Investigação 2d20 +5')
    expect(item(view, 'athlete').fit).toBe('Acrobacia 2d20 +5 · Atletismo 1d20 +5')
    expect(item(view, 'amnesiac').fit).toBeNull()

    const athlete = getOriginStepView(ordemDraft({ attributes: { ...BALANCED }, origin: 'athlete' }), true)
    expect(athlete.focus!.help).toBe('Com os seus atributos: Acrobacia 2d20 +5 e Atletismo 1d20 +5.')
    const amnesiac = getOriginStepView(ordemDraft({ attributes: { ...BALANCED }, origin: 'amnesiac', originGmSkillChoices: ['stealth'] }), true)
    expect(amnesiac.focus!.help).toBe('Com os seus atributos: Furtividade 2d20 +5.')
  })
})
