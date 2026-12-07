import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { EMPTY_DRAFT } from '@rpg/rules/systems/ordem/types/character'
import { completeDraft } from '@rpg/rules/test/ordemFixtures'
import { useOrdemStore, AUTOSAVE_DELAY_MS } from '../characterStore'
import { loadLibrary } from '../../storage/storage'
import { useAppStore } from '../../../../core/stores/appStore'

beforeEach(() => {
  // newCharacter grava a alteração pendente do teste anterior — só depois o storage é limpo
  useOrdemStore.getState().newCharacter()
  localStorage.clear()
  useOrdemStore.setState({ library: [] })
})

/** Esconde a aba (troca de app no celular): `visibilitychange` com o documento oculto. */
function hidePage(): void {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  try {
    document.dispatchEvent(new Event('visibilitychange'))
  } finally {
    Reflect.deleteProperty(document, 'visibilityState')
  }
}

/** Uma ficha completa já na biblioteca, aberta no criador; devolve o id dela. */
function openSaved(name = 'Agente Lia'): string {
  useOrdemStore.getState().importDraft(completeDraft({ name }))
  return useOrdemStore.getState().currentId!
}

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
  it('goToStep alcança qualquer etapa numa ficha em branco, em qualquer ordem', () => {
    useOrdemStore.getState().goToStep('equipment')
    expect(useOrdemStore.getState().currentStep).toBe('equipment')
    useOrdemStore.getState().goToStep('review')
    expect(useOrdemStore.getState().currentStep).toBe('review')
    useOrdemStore.getState().goToStep('attributes')
    expect(useOrdemStore.getState().currentStep).toBe('attributes')
  })

  it('ignora etapa inexistente (ficha salva de uma versão antiga)', () => {
    useOrdemStore.getState().goToStep('rituals')
    // @ts-expect-error — passo inválido vindo de fora
    useOrdemStore.getState().goToStep('nao-existe')
    expect(useOrdemStore.getState().currentStep).toBe('rituals')
  })

  it('nextStep avança com o passo atual incompleto (o gate é só na Revisão)', () => {
    expect(useOrdemStore.getState().currentStep).toBe('name')
    useOrdemStore.getState().nextStep()
    expect(useOrdemStore.getState().currentStep).toBe('attributes')
  })

  it('nextStep não passa da última etapa', () => {
    useOrdemStore.getState().goToStep('review')
    useOrdemStore.getState().nextStep()
    expect(useOrdemStore.getState().currentStep).toBe('review')
  })

  it('navegar grava a ficha que tem o que guardar, na etapa em que ela ficou; a em branco, não', () => {
    useOrdemStore.getState().goToStep('origin')
    expect(loadLibrary()).toEqual([])
    useOrdemStore.getState().setName('Agente Lia')
    useOrdemStore.getState().goToStep('class')
    expect(loadLibrary().some(c => c.draft.name === 'Agente Lia' && c.step === 'class')).toBe(true)
    useOrdemStore.getState().prevStep()
    expect(loadLibrary().some(c => c.draft.name === 'Agente Lia' && c.step === 'origin')).toBe(true)
  })

  it('o "Alterar" da Revisão marca a volta a ela, e qualquer outra navegação desmarca', () => {
    const id = openSaved()
    const { goToStep } = useOrdemStore.getState()
    goToStep('class', { fromReview: true })
    expect(useOrdemStore.getState()).toMatchObject({ currentStep: 'class', returnToReview: true })
    goToStep('origin')
    expect(useOrdemStore.getState()).toMatchObject({ currentStep: 'origin', returnToReview: false })
    // O "Alterar" da etapa já aberta só marca a volta.
    goToStep('origin', { fromReview: true })
    expect(useOrdemStore.getState()).toMatchObject({ currentStep: 'origin', returnToReview: true })
    goToStep('skills')
    expect(useOrdemStore.getState().returnToReview).toBe(false)
    // Na própria Revisão, não há volta a marcar.
    goToStep('review', { fromReview: true })
    expect(useOrdemStore.getState()).toMatchObject({ currentStep: 'review', returnToReview: false })

    goToStep('name', { fromReview: true })
    useOrdemStore.getState().goToGallery()
    useOrdemStore.getState().openCharacter(id)
    expect(useOrdemStore.getState().returnToReview).toBe(false)
  })
})

describe('useOrdemStore — importar e concluir', () => {
  it('ficha completa importada abre na Revisão e entra na biblioteca', () => {
    useOrdemStore.getState().importDraft(completeDraft({ name: 'Agente Rui', class: 'occultist', nex: 55 }))
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', currentStep: 'review', ready: false })
    expect(loadLibrary().some(c => c.draft.name === 'Agente Rui')).toBe(true)
  })

  it('ficha incompleta importada abre na primeira etapa com pendência, na ordem do criador', () => {
    const draft = completeDraft({ name: 'Agente Rui', class: 'occultist', nex: 55 })
    useOrdemStore.getState().importDraft({ ...draft, ritualChoices: [] })
    expect(useOrdemStore.getState().currentStep).toBe('rituals')
    useOrdemStore.getState().restoreCharacters([{ ...draft, ritualChoices: [] }])
    expect(useOrdemStore.getState().library.filter(c => c.step === 'rituals')).toHaveLength(2)
  })

  it('o "Concluir ficha" (conclude) grava a ficha e fica no criador, na Ficha pronta; navegar sai dela', () => {
    useAppStore.getState().setActiveSystem('ordem')
    useOrdemStore.getState().setName('Agente Lia')
    useOrdemStore.getState().conclude()
    expect(useAppStore.getState().activeSystemId).toBe('ordem')
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', ready: true })
    expect(loadLibrary().some(c => c.draft.name === 'Agente Lia')).toBe(true)

    // A impressão aberta da Ficha pronta volta a ela.
    useOrdemStore.getState().goToPrint()
    useOrdemStore.getState().exitPrint()
    expect(useOrdemStore.getState()).toMatchObject({ view: 'wizard', ready: true })

    // O "Ajustar" leva à Revisão, fora da Ficha pronta.
    useOrdemStore.getState().goToStep('review')
    expect(useOrdemStore.getState().ready).toBe(false)
    useOrdemStore.getState().conclude()
    useOrdemStore.getState().goToGallery()
    expect(useOrdemStore.getState()).toMatchObject({ view: 'gallery', ready: false })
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

  it('trocar de classe mantém os aumentos de atributo, que não dependem dela e se escolhem antes, na etapa Atributos', () => {
    const store = useOrdemStore.getState()
    store.updateDraft({ nex: 50 })
    store.setAttributeIncreaseChoice(0, 'vigor')
    store.setAttributeIncreaseChoice(1, 'presence')
    store.setClass('occultist')
    store.setClass('combatant')
    expect(useOrdemStore.getState().draft.attributeIncreaseChoices).toEqual(['vigor', 'presence'])
  })
})

describe('useOrdemStore — escolhas de poder paranormal', () => {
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

// O mesmo salvamento automático do D&D (decisão de 2026-10-26), que o criador novo do Ordem
// (o redesenho Grimório, C5) passou a ter: o criador não tem mais botão de salvar.
describe('useOrdemStore — salvamento automático a cada alteração', () => {
  const stored = (id: string) => loadLibrary().find(c => c.id === id)

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('grava a alteração depois da espera, sem precisar navegar, e a galeria acompanha', () => {
    const id = openSaved()
    useOrdemStore.getState().setName('Agente Lia, a Breve')
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1)
    expect(stored(id)?.draft.name).toBe('Agente Lia')
    vi.advanceTimersByTime(1)
    expect(stored(id)?.draft.name).toBe('Agente Lia, a Breve')
    expect(stored(id)?.step).toBe('review')
    expect(useOrdemStore.getState().library.find(c => c.id === id)?.draft.name).toBe('Agente Lia, a Breve')
  })

  it('várias alterações em sequência viram uma gravação só', () => {
    const id = openSaved()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const store = useOrdemStore.getState()
    store.setName('L')
    vi.advanceTimersByTime(100)
    store.setName('Li')
    vi.advanceTimersByTime(100)
    store.setNex(35)
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS - 1)
    expect(setItem).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(stored(id)?.draft).toMatchObject({ name: 'Li', nex: 35 })
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(setItem).toHaveBeenCalledTimes(1)
  })

  it('setter que não muda o draft não grava; navegar grava na hora e descarta o timer', () => {
    openSaved()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    useOrdemStore.getState().setParanormalSubChoice('slot-3', { element: 'death' }) // fonte sem escolha: nada muda
    useOrdemStore.getState().clearPowerChoice(5) // espaço vazio: nada muda
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS)
    expect(setItem).not.toHaveBeenCalled()

    useOrdemStore.getState().setName('Agente Lia II')
    useOrdemStore.getState().goToStep('name')
    expect(setItem).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(setItem).toHaveBeenCalledTimes(1)
  })

  it('ficha nova só com o NEX não vira entrada na galeria; com nome, passa a existir', () => {
    useOrdemStore.getState().setNex(35)
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS)
    expect(loadLibrary()).toEqual([])
    expect(useOrdemStore.getState().library).toEqual([])

    useOrdemStore.getState().setName('Agente Rui')
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS)
    const id = useOrdemStore.getState().currentId!
    expect(stored(id)?.draft).toMatchObject({ name: 'Agente Rui', nex: 35 })
    expect(stored(id)?.step).toBe('name')
  })

  it('percorrer o criador em branco não deixa "(sem nome)" na galeria', () => {
    const { goToStep, nextStep, goToGallery } = useOrdemStore.getState()
    goToStep('class')
    nextStep()
    goToStep('rituals')
    expect(useOrdemStore.getState().currentStep).toBe('rituals')
    goToGallery()
    expect(loadLibrary()).toEqual([])
    expect(useOrdemStore.getState().library).toEqual([])
  })

  it('ficha nova sem nome, mas com uma escolha, é guardada', () => {
    useOrdemStore.getState().setOrigin('academic')
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS)
    const id = useOrdemStore.getState().currentId!
    expect(stored(id)?.draft).toMatchObject({ name: '', origin: 'academic' })

    useOrdemStore.getState().newCharacter()
    useOrdemStore.getState().setClass('occultist')
    useOrdemStore.getState().goToStep('skills') // a navegação também grava
    expect(loadLibrary().map(c => c.draft.origin ?? c.draft.class).sort()).toEqual(['academic', 'occultist'])
  })

  it('trocar de ficha grava a pendente na ficha certa — o timer não escreve na outra', () => {
    const idA = openSaved('Alda')
    const idB = openSaved('Bento')
    useOrdemStore.getState().openCharacter(idA)
    useOrdemStore.getState().setName('Alda, a Breve')
    const bBefore = stored(idB)

    useOrdemStore.getState().openCharacter(idB) // antes da espera acabar
    expect(stored(idA)?.draft.name).toBe('Alda, a Breve')
    expect(useOrdemStore.getState().draft.name).toBe('Bento')

    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(stored(idB)).toEqual(bBefore)
    expect(stored(idA)?.draft.name).toBe('Alda, a Breve')
  })

  it('ficha nova, volta à galeria, impressão e Concluir também gravam a pendente antes', () => {
    const id = openSaved()
    useOrdemStore.getState().setNex(65)
    useOrdemStore.getState().newCharacter()
    expect(stored(id)?.draft.nex).toBe(65)
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(loadLibrary()).toHaveLength(1) // a ficha em branco não entrou

    useOrdemStore.getState().openCharacter(id)
    useOrdemStore.getState().setName('') // sem nome, a galeria sozinha não gravaria
    useOrdemStore.getState().goToGallery()
    expect(stored(id)?.draft.name).toBe('')

    useOrdemStore.getState().openCharacter(id)
    useOrdemStore.getState().setName('Agente Lia')
    useOrdemStore.getState().printCharacter(id)
    expect(stored(id)?.draft.name).toBe('Agente Lia')
    useOrdemStore.getState().exitPrint()

    useOrdemStore.getState().openCharacter(id)
    useOrdemStore.getState().setNex(70)
    useOrdemStore.getState().conclude()
    expect(stored(id)?.draft.nex).toBe(70)
  })

  it('excluir a ficha aberta descarta a gravação pendente (não a recria)', () => {
    const id = openSaved()
    useOrdemStore.getState().setName('Fantasma')
    useOrdemStore.getState().deleteCharacter(id)
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(stored(id)).toBeUndefined()
    expect(loadLibrary()).toEqual([])
  })

  it('fechar ou esconder a aba grava na hora, sem esperar o timer', () => {
    const id = openSaved()
    useOrdemStore.getState().setName('Último clique')
    window.dispatchEvent(new Event('pagehide'))
    expect(stored(id)?.draft.name).toBe('Último clique')

    useOrdemStore.getState().setName('Aba escondida')
    hidePage()
    expect(stored(id)?.draft.name).toBe('Aba escondida')
  })

  it('reler a biblioteca (a sincronização) não agenda gravação nem mexe na ficha aberta', () => {
    const id = openSaved()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    useOrdemStore.getState().reloadLibrary()
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS * 3)
    expect(setItem).not.toHaveBeenCalled()
    expect(useOrdemStore.getState()).toMatchObject({ currentId: id, currentStep: 'review' })
  })
})

// O "⋯" da ficha na galeria nova: "Editar ficha" abre a Revisão, e "Imprimir / PDF" abre a impressão
// direto, sem passar pelo criador. Sair da impressão volta para onde se estava.
describe('useOrdemStore — abrir pela galeria: a etapa pedida e a impressão', () => {
  beforeEach(() => {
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
