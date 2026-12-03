import { describe, it, expect, beforeEach } from 'vitest'
import { EMPTY_DRAFT } from '@rpg/rules/systems/ordem/types/character'
import { useOrdemStore } from '../characterStore'
import { useAppStore } from '../../../../core/stores/appStore'

describe('useOrdemStore — sair para a galeria global', () => {
  it('reset() volta para a galeria global unificada (activeSystemId = null)', () => {
    useAppStore.getState().setActiveSystem('ordem')
    useOrdemStore.getState().reset()
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })

  it('goToGallery() volta para a galeria global unificada (activeSystemId = null)', () => {
    useAppStore.getState().setActiveSystem('ordem')
    useOrdemStore.getState().goToGallery()
    expect(useAppStore.getState().activeSystemId).toBeNull()
  })
})

describe('useOrdemStore — navegação livre entre etapas', () => {
  beforeEach(() => {
    localStorage.clear()
    useOrdemStore.getState().newCharacter()
  })

  it('goToStep alcança qualquer etapa numa ficha em branco, em qualquer ordem', () => {
    useOrdemStore.getState().goToStep('equipment')
    expect(useOrdemStore.getState().currentStep).toBe('equipment')
    useOrdemStore.getState().goToStep('review')
    expect(useOrdemStore.getState().currentStep).toBe('review')
    useOrdemStore.getState().goToStep('attributes')
    expect(useOrdemStore.getState().currentStep).toBe('attributes')
  })

  it('nextStep avança com o passo atual incompleto (o gate é só na Revisão)', () => {
    expect(useOrdemStore.getState().currentStep).toBe('name')
    useOrdemStore.getState().nextStep()
    expect(useOrdemStore.getState().currentStep).toBe('attributes')
  })

  it('pular de etapa persiste a ficha na biblioteca, no passo em que ela ficou', () => {
    useOrdemStore.getState().goToStep('origin')
    expect(useOrdemStore.getState().library.some(c => c.step === 'origin')).toBe(true)
  })

  it('nextStep não passa da última etapa', () => {
    useOrdemStore.getState().goToStep('review')
    useOrdemStore.getState().nextStep()
    expect(useOrdemStore.getState().currentStep).toBe('review')
  })
})

describe('useOrdemStore — setClass', () => {
  beforeEach(() => {
    useOrdemStore.getState().reset()
  })

  it('trocar de classe descarta escolhas dependentes de classe, incluindo rituais', () => {
    const store = useOrdemStore.getState()

    // Vira Ocultista e escolhe rituais + poderes.
    store.setClass('occultist')
    store.updateDraft({
      ritualChoices: ['amaldicoar-arma', 'luz'],
      powerChoices: ['algum-poder'],
      trilha: 'alguma-trilha',
    })
    expect(useOrdemStore.getState().draft.ritualChoices.length).toBe(2)

    // Troca para Combatente: rituais (e as demais escolhas de classe) devem sumir,
    // para não vazar rituais numa ficha de não-conjurador.
    store.setClass('combatant')
    const draft = useOrdemStore.getState().draft
    expect(draft.ritualChoices).toEqual([])
    expect(draft.powerChoices).toEqual([])
    expect(draft.trilha).toBeNull()
  })

  it('trocar de classe limpa poderes paranormais de slots/Versatilidade, mas preserva o da origem e a afinidade', () => {
    const store = useOrdemStore.getState()
    store.setClass('occultist')
    store.setParanormalPowerChoice('slot-0', 'iron-blood')
    store.setParanormalPowerChoice('versatility', 'fortunate')
    store.setParanormalPowerChoice('origin', 'sensitive')
    store.setAffinityElement('death')

    store.setClass('combatant')
    const draft = useOrdemStore.getState().draft
    expect(draft.paranormalPowerChoices).toEqual({ origin: { powerId: 'sensitive' } })
    expect(draft.affinityElement).toBe('death')
  })
})

describe('useOrdemStore — escolhas de poder paranormal', () => {
  beforeEach(() => {
    useOrdemStore.getState().newCharacter()
  })

  it('trocar o poder da instância zera as sub-escolhas', () => {
    const store = useOrdemStore.getState()
    store.setParanormalPowerChoice('slot-0', 'resist-element')
    store.setParanormalSubChoice('slot-0', { element: 'blood' })
    expect(useOrdemStore.getState().draft.paranormalPowerChoices['slot-0']).toEqual({
      powerId: 'resist-element',
      element: 'blood',
    })

    store.setParanormalPowerChoice('slot-0', 'learn-ritual')
    expect(useOrdemStore.getState().draft.paranormalPowerChoices['slot-0']).toEqual({ powerId: 'learn-ritual' })
  })

  it('setParanormalPowerChoice(null) remove a entrada da fonte', () => {
    const store = useOrdemStore.getState()
    store.setParanormalPowerChoice('slot-1', 'fortunate')
    store.setParanormalPowerChoice('slot-1', null)
    expect(useOrdemStore.getState().draft.paranormalPowerChoices['slot-1']).toBeUndefined()
  })

  it('setParanormalSubChoice numa fonte sem escolha é no-op', () => {
    useOrdemStore.getState().setParanormalSubChoice('slot-3', { element: 'death' })
    expect(useOrdemStore.getState().draft.paranormalPowerChoices['slot-3']).toBeUndefined()
  })
})

describe('useOrdemStore — powerParams órfãos ao trocar o poder', () => {
  beforeEach(() => {
    useOrdemStore.getState().newCharacter()
  })

  it('trocar o poder do slot descarta os parâmetros da instância antiga', () => {
    const store = useOrdemStore.getState()
    store.setPowerChoice(0, 'skill-training')
    store.updateDraft({ powerParams: { 'slot-0': ['fighting', 'aim'] } })

    store.setPowerChoice(0, 'element-specialist')
    expect(useOrdemStore.getState().draft.powerParams['slot-0']).toBeUndefined()
  })

  it('re-selecionar o mesmo poder do slot preserva os parâmetros', () => {
    const store = useOrdemStore.getState()
    store.setPowerChoice(0, 'skill-training')
    store.updateDraft({ powerParams: { 'slot-0': ['fighting', 'aim'] } })

    store.setPowerChoice(0, 'skill-training')
    expect(useOrdemStore.getState().draft.powerParams['slot-0']).toEqual(['fighting', 'aim'])
  })

  it('só limpa os parâmetros do próprio slot', () => {
    const store = useOrdemStore.getState()
    store.setPowerChoice(0, 'skill-training')
    store.setPowerChoice(1, 'element-specialist')
    store.updateDraft({ powerParams: { 'slot-0': ['fighting', 'aim'], 'slot-1': ['blood'] } })

    store.setPowerChoice(0, 'transcend')
    expect(useOrdemStore.getState().draft.powerParams).toEqual({ 'slot-1': ['blood'] })
  })

  it('trocar o poder da Versatilidade descarta os parâmetros da instância versatility', () => {
    const store = useOrdemStore.getState()
    store.setVersatilityChoice({ kind: 'power', powerId: 'skill-training' })
    store.updateDraft({ powerParams: { versatility: ['fighting', 'aim'] } })

    store.setVersatilityChoice({ kind: 'power', powerId: 'element-specialist' })
    expect(useOrdemStore.getState().draft.powerParams['versatility']).toBeUndefined()

    store.updateDraft({ powerParams: { versatility: ['blood'] } })
    store.setVersatilityChoice({ kind: 'trilha', trilhaId: 'conduit' })
    expect(useOrdemStore.getState().draft.powerParams['versatility']).toBeUndefined()
  })
})

// O "⋯" da ficha na galeria nova: "Editar ficha" abre a Revisão, e "Imprimir / PDF" abre a impressão
// direto, sem passar pelo criador. Sair da impressão volta para onde se estava.
describe('useOrdemStore — abrir pela galeria: a etapa pedida e a impressão', () => {
  beforeEach(() => {
    localStorage.clear()
    useOrdemStore.setState({ library: [] })
    useOrdemStore.getState().restoreCharacters([{ ...EMPTY_DRAFT, name: 'Agente Lia' }])
  })

  const saved = () => useOrdemStore.getState().library[0]

  it('openCharacter abre na etapa em que a ficha parou, ou na pedida', () => {
    useOrdemStore.getState().openCharacter(saved().id)
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', currentId: saved().id, currentStep: saved().step })
    useOrdemStore.getState().openCharacter(saved().id, 'review')
    expect(useOrdemStore.getState().currentStep).toBe('review')
  })

  it('a impressão aberta pela galeria volta à galeria global; a do criador, ao criador', () => {
    const char = saved()
    useAppStore.getState().setActiveSystem('ordem')
    useOrdemStore.getState().printCharacter(char.id)
    expect(useOrdemStore.getState()).toMatchObject({ view: 'print', currentId: char.id, draft: char.draft })
    useOrdemStore.getState().exitPrint()
    expect(useOrdemStore.getState()).toMatchObject({ view: 'gallery', currentId: null })
    expect(useAppStore.getState().activeSystemId).toBeNull()

    useOrdemStore.getState().openCharacter(char.id, 'review')
    useOrdemStore.getState().goToPrint()
    useOrdemStore.getState().exitPrint()
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', currentStep: 'review' })
  })
})
