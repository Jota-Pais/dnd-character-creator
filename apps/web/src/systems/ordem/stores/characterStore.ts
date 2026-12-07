import { create } from 'zustand'
import type { OrdemAttributes, OrdemCharacterDraft, ParanormalPowerChoice, ParanormalSourceKey, WizardStep } from '@rpg/rules/systems/ordem/types/character'
import type { ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import { WIZARD_STEPS, EMPTY_DRAFT } from '@rpg/rules/systems/ordem/types/character'
import { CREATOR_STEPS, getResumeStep } from '@rpg/rules/systems/ordem/utils/creatorSteps'
import { canonicalJson } from '@rpg/rules/core/utils/canonicalJson'
import { loadLibrary, saveCharacterEntry, deleteCharacterEntry, newId, type SavedCharacter } from '../storage/storage'
import { useAppStore } from '../../../core/stores/appStore'

const initialLibrary = loadLibrary()

export type AppView = 'gallery' | 'wizard' | 'print'

type CharacterStore = {
  view: AppView
  library: SavedCharacter[]
  currentId: string | null
  currentStep: WizardStep
  draft: OrdemCharacterDraft
  /** A etapa aberta veio do "Alterar" da Revisão: o botão de ouro do criador volta a ela. */
  returnToReview: boolean
  /** A Ficha pronta, no lugar do criador, depois do "Concluir ficha" (`conclude`). */
  ready: boolean
  /** De onde se chegou à impressão: do criador (a Revisão) ou da galeria (o "⋯" da ficha). Sair dela volta para lá. */
  printFrom: 'wizard' | 'gallery'

  newCharacter: () => void
  /** Abre a ficha no criador, na etapa em que ela parou ou na pedida (o "Editar ficha" da galeria abre a Revisão). */
  openCharacter: (id: string, step?: WizardStep) => void
  duplicateCharacter: (id: string) => void
  deleteCharacter: (id: string) => void
  goToGallery: () => void
  goToPrint: () => void
  /** Abre a ficha salva direto na impressão, pela galeria; sair dela volta à galeria. A ficha não muda. */
  printCharacter: (id: string) => void
  exitPrint: () => void

  setName: (name: string) => void
  setNex: (nex: number) => void
  setAttribute: (attribute: keyof OrdemAttributes, value: number) => void
  setOrigin: (originId: string) => void
  setOriginGmSkillChoices: (skillIds: string[]) => void
  setClass: (classId: OrdemCharacterDraft['class']) => void
  setChoiceGroupPick: (groupIndex: number, skillId: string) => void
  setFreeSkillChoices: (skillIds: string[]) => void
  setTrilha: (trilhaId: string) => void
  setPowerChoice: (slotIndex: number, powerId: string) => void
  clearPowerChoice: (slotIndex: number) => void
  setAttributeIncreaseChoice: (slotIndex: number, attribute: keyof OrdemAttributes) => void
  setSkillGradeChoice: (slotIndex: number, skillIds: string[]) => void
  setVersatilityChoice: (choice: OrdemCharacterDraft['versatilityChoice']) => void
  setParanormalPowerChoice: (sourceKey: ParanormalSourceKey, powerId: string | null) => void
  setParanormalSubChoice: (sourceKey: ParanormalSourceKey, sub: Partial<Omit<ParanormalPowerChoice, 'powerId'>>) => void
  setAffinityElement: (element: ParanormalElement | null) => void
  updateDraft: (partial: Partial<OrdemCharacterDraft>) => void

  /** O "Continuar" e o "Voltar" do criador de hoje (`legacyCreator`), até a troca. */
  nextStep: () => void
  prevStep: () => void
  /** Vai à etapa. `fromReview`: o "Alterar" da Revisão, que volta a ela (`returnToReview`). */
  goToStep: (step: WizardStep, options?: { fromReview?: boolean }) => void
  reset: () => void
  /** "Concluir ficha": grava a ficha e mostra a Ficha pronta (`ready`), no lugar do criador. */
  conclude: () => void
  /** Ficha lida de um arquivo: entra como ficha nova, na primeira etapa com pendência (ou na Revisão). */
  importDraft: (draft: OrdemCharacterDraft) => void
  /** As fichas de uma cópia de segurança (libraryBackup): fichas novas, com a galeria aberta. */
  restoreCharacters: (drafts: OrdemCharacterDraft[]) => void
  /**
   * Relê a biblioteca do aparelho: a sincronização gravou nela o que veio do servidor. Não mexe na
   * ficha aberta, na etapa nem na tela, e não agenda o salvamento automático (não é alteração do
   * jogador: não passa pelo `editDraft`).
   */
  reloadLibrary: () => void
}

const BLANK_DRAFT = canonicalJson(EMPTY_DRAFT)

/**
 * A ficha tem o que guardar: um nome ou alguma escolha fora da etapa Nome e NEX (atributos, origem,
 * classe…). O NEX sozinho não conta — é o campo ao lado do nome. Ficha nova sem isso não entra na
 * biblioteca, nem navegando: o criador percorrido em branco não deixa "(sem nome)" na galeria. A que
 * já está lá é sempre atualizada — apagar o nome não descarta as escolhas.
 */
function hasDraftContent(draft: OrdemCharacterDraft): boolean {
  if (draft.name.trim()) return true
  return canonicalJson({ ...draft, name: EMPTY_DRAFT.name, nex: EMPTY_DRAFT.nex }) !== BLANK_DRAFT
}

/** Gravar a ficha aberta: a que já está na biblioteca, sempre; a nova, só com o que guardar. */
function shouldPersist(state: { currentId: string | null; library: SavedCharacter[]; draft: OrdemCharacterDraft }): boolean {
  const inLibrary = state.currentId !== null && state.library.some(c => c.id === state.currentId)
  return inLibrary || hasDraftContent(state.draft)
}

function persistCurrent(currentId: string | null, draft: OrdemCharacterDraft, step: WizardStep): { id: string; library: SavedCharacter[] } {
  const id = currentId ?? newId()
  const library = saveCharacterEntry({ id, updatedAt: Date.now(), step, draft })
  return { id, library }
}

// ── Salvamento automático ────────────────────────────────────────────────────
// Toda alteração do jogador no draft é gravada sozinha, AUTOSAVE_DELAY_MS depois da última
// (cliques em sequência viram uma gravação só), como no D&D. Navegar entre etapas continua gravando
// na hora, e trocar de ficha (abrir, nova, importar, duplicar, galeria, Concluir, imprimir) grava
// antes o que estava pendente — o timer nunca dispara depois da troca, então não escreve na ficha
// errada.

/** Espera, depois da última alteração do draft, até gravar a ficha. */
export const AUTOSAVE_DELAY_MS = 400

let autosaveTimer: ReturnType<typeof setTimeout> | null = null

function cancelAutosave(): void {
  if (autosaveTimer === null) return
  clearTimeout(autosaveTimer)
  autosaveTimer = null
}

/**
 * Grava agora a alteração pendente, se houver, pela regra de existência de `shouldPersist`: a
 * ficha que já está na biblioteca é sempre atualizada; a nova só entra com nome ou alguma escolha.
 */
export function flushAutosave(): void {
  if (autosaveTimer === null) return
  cancelAutosave()
  const state = useOrdemStore.getState()
  if (!shouldPersist(state)) return
  const { currentId, draft, currentStep } = state
  const saved = persistCurrent(currentId, draft, currentStep)
  useOrdemStore.setState({ currentId: saved.id, library: saved.library })
}

function scheduleAutosave(): void {
  cancelAutosave()
  autosaveTimer = setTimeout(flushAutosave, AUTOSAVE_DELAY_MS)
}

/**
 * Alteração do jogador no draft: aplica e, se o draft mudou, agenda o salvamento automático.
 * Todo setter de draft passa por aqui; carregar uma ficha (abrir, nova, importar) não.
 */
function editDraft(update: (state: CharacterStore) => Partial<CharacterStore>): void {
  const before = useOrdemStore.getState().draft
  useOrdemStore.setState(update)
  if (useOrdemStore.getState().draft !== before) scheduleAutosave()
}

/**
 * Leva o criador à etapa: grava a ficha na hora (a navegação já grava o draft inteiro, e o timer
 * pendente sai), pela regra de existência. `returnToReview`: a etapa veio do "Alterar" da Revisão.
 */
function moveTo(step: WizardStep, returnToReview: boolean): void {
  const state = useOrdemStore.getState()
  cancelAutosave()
  if (!shouldPersist(state)) {
    useOrdemStore.setState({ currentStep: step, returnToReview, ready: false })
    return
  }
  const { id, library } = persistCurrent(state.currentId, state.draft, step)
  useOrdemStore.setState({ currentStep: step, currentId: id, library, returnToReview, ready: false })
}

export const useOrdemStore = create<CharacterStore>((set, get) => ({
  view: initialLibrary.length > 0 ? 'gallery' : 'wizard',
  library: initialLibrary,
  currentId: initialLibrary.length > 0 ? null : newId(),
  currentStep: 'name',
  draft: { ...EMPTY_DRAFT },
  returnToReview: false,
  ready: false,
  printFrom: 'wizard',

  newCharacter: () => {
    flushAutosave()
    set({ view: 'wizard', currentId: newId(), currentStep: 'name', draft: { ...EMPTY_DRAFT }, returnToReview: false, ready: false })
  },

  openCharacter: (id, step) => {
    flushAutosave()
    set(state => {
      const char = state.library.find(c => c.id === id)
      if (!char) return {}
      return { view: 'wizard', currentId: id, currentStep: step ?? char.step, draft: char.draft, returnToReview: false, ready: false }
    })
  },

  duplicateCharacter: (id) => {
    flushAutosave() // a cópia leva a última alteração, se for da ficha aberta
    set(state => {
      const char = state.library.find(c => c.id === id)
      if (!char) return {}
      const copy = structuredClone(char.draft)
      copy.name = `${copy.name} (cópia)`.trim()
      const library = saveCharacterEntry({ id: newId(), updatedAt: Date.now(), step: char.step, draft: copy })
      return { library }
    })
  },

  deleteCharacter: (id) => {
    // excluir a ficha aberta descarta a gravação pendente — senão o timer a recriaria
    if (get().currentId === id) cancelAutosave()
    set(state => {
      const library = deleteCharacterEntry(id)
      return { library, currentId: state.currentId === id ? null : state.currentId }
    })
  },

  goToGallery: () => {
    flushAutosave()
    set(state => {
      // salva a ficha atual antes de sair (se tem o que guardar)
      if (shouldPersist(state)) {
        const { library } = persistCurrent(state.currentId, state.draft, state.currentStep)
        return { view: 'gallery', library, ready: false }
      }
      return { view: 'gallery', ready: false }
    })
    // Sai para a galeria GLOBAL unificada (os dois sistemas juntos), não a galeria interna.
    useAppStore.getState().setActiveSystem(null)
  },

  goToPrint: () => set({ view: 'print', printFrom: 'wizard' }),

  printCharacter: (id) => {
    flushAutosave() // a alteração pendente da ficha aberta vai para ela, não para a impressa
    const char = get().library.find(c => c.id === id)
    if (!char) return
    set({ view: 'print', printFrom: 'gallery', currentId: id, currentStep: char.step, draft: char.draft })
  },

  exitPrint: () => {
    if (get().printFrom === 'wizard') {
      set({ view: 'wizard' })
      return
    }
    // Vinda da galeria, a impressão volta a ela. A ficha não mudou: nada a regravar.
    set({ view: 'gallery', currentId: null, printFrom: 'wizard' })
    useAppStore.getState().setActiveSystem(null)
  },

  setName: (name) => editDraft(state => ({ draft: { ...state.draft, name } })),

  setNex: (nex) => editDraft(state => ({ draft: { ...state.draft, nex } })),

  setAttribute: (attribute, value) =>
    editDraft(state => ({
      draft: { ...state.draft, attributes: { ...state.draft.attributes, [attribute]: value } },
    })),

  setOrigin: (originId) =>
    editDraft(state => ({
      draft: { ...state.draft, origin: originId, originGmSkillChoices: [] },
    })),

  setOriginGmSkillChoices: (skillIds) =>
    editDraft(state => ({ draft: { ...state.draft, originGmSkillChoices: skillIds } })),

  setClass: (classId) =>
    editDraft(state => ({
      draft: {
        ...state.draft,
        class: classId,
        classChoiceGroupPicks: [],
        classFreeSkillChoices: [],
        // Perito é habilidade do Especialista — trocar de classe descarta as perícias escolhidas.
        expertSkillChoices: [],
        trilha: null,
        powerChoices: [],
        // Os aumentos de atributo (NEX 20%, 50%, 80% e 95%) ficam: não dependem da classe, e no
        // criador a etapa Atributos, onde eles se escolhem, vem antes da Classe.
        skillGradeChoices: [],
        versatilityChoice: null,
        // Rituais são exclusivos do Ocultista — trocar de classe descarta escolhas
        // anteriores para não vazar rituais numa ficha de não-conjurador.
        ritualChoices: [],
        ritualElementChoices: {},
        // Idem pros slots bônus de trilha (Saber Ampliado / Grimório): a trilha foi descartada.
        bonusRitualChoices: {},
        // Poderes paranormais de slots/Versatilidade pertencem à classe descartada; o da
        // origem (Traços do Outro Lado) sobrevive. `affinityElement` depende só de NEX.
        paranormalPowerChoices: state.draft.paranormalPowerChoices.origin
          ? { origin: state.draft.paranormalPowerChoices.origin }
          : {},
      },
    })),

  setChoiceGroupPick: (groupIndex, skillId) =>
    editDraft(state => {
      const picks = [...state.draft.classChoiceGroupPicks]
      picks[groupIndex] = skillId
      return { draft: { ...state.draft, classChoiceGroupPicks: picks } }
    }),

  setFreeSkillChoices: (skillIds) =>
    editDraft(state => ({ draft: { ...state.draft, classFreeSkillChoices: skillIds } })),

  setTrilha: (trilhaId) =>
    editDraft(state => ({ draft: { ...state.draft, trilha: trilhaId } })),

  setPowerChoice: (slotIndex, powerId) =>
    editDraft(state => {
      const choices = [...state.draft.powerChoices]
      const previous = choices[slotIndex]
      const changed = previous !== powerId
      choices[slotIndex] = powerId
      if (!changed) return { draft: { ...state.draft, powerChoices: choices } }
      // Trocar o poder do slot descarta os parâmetros da instância antiga — senão um
      // skill-training→element-specialist herda 2 perícias num spec de 1 elemento e
      // arePowerParamsComplete nunca valida o passo.
      const powerParams = { ...state.draft.powerParams }
      delete powerParams[`slot-${slotIndex}`]
      // Sair de um Transcender leva embora o poder paranormal daquele slot: guardado, ele
      // ressuscitaria (já sem valer o NEX de aquisição) se o Transcender voltasse ao mesmo slot.
      const paranormalPowerChoices = { ...state.draft.paranormalPowerChoices }
      if (previous === 'transcend') delete paranormalPowerChoices[`slot-${slotIndex}` as ParanormalSourceKey]
      return { draft: { ...state.draft, powerChoices: choices, powerParams, paranormalPowerChoices } }
    }),

  // Soltar um poder escolhido (o card do catálogo desmarca): o slot volta a ficar livre e leva
  // consigo o que só existia por causa dele — parâmetros e, se era Transcender, o poder paranormal.
  clearPowerChoice: (slotIndex) =>
    editDraft(state => {
      const choices = [...state.draft.powerChoices]
      const previous = choices[slotIndex]
      if (!previous) return {}
      choices[slotIndex] = null
      const powerParams = { ...state.draft.powerParams }
      delete powerParams[`slot-${slotIndex}`]
      const paranormalPowerChoices = { ...state.draft.paranormalPowerChoices }
      if (previous === 'transcend') delete paranormalPowerChoices[`slot-${slotIndex}` as ParanormalSourceKey]
      return { draft: { ...state.draft, powerChoices: choices, powerParams, paranormalPowerChoices } }
    }),

  setAttributeIncreaseChoice: (slotIndex, attribute) =>
    editDraft(state => {
      const choices = [...state.draft.attributeIncreaseChoices]
      choices[slotIndex] = attribute
      return { draft: { ...state.draft, attributeIncreaseChoices: choices } }
    }),

  setSkillGradeChoice: (slotIndex, skillIds) =>
    editDraft(state => {
      const choices = [...state.draft.skillGradeChoices]
      choices[slotIndex] = skillIds
      return { draft: { ...state.draft, skillGradeChoices: choices } }
    }),

  setVersatilityChoice: (choice) =>
    editDraft(state => {
      const prev = state.draft.versatilityChoice
      const samePower = prev?.kind === 'power' && choice?.kind === 'power' && prev.powerId === choice.powerId
      if (samePower) return { draft: { ...state.draft, versatilityChoice: choice } }
      // Mesma limpeza do setPowerChoice, para a instância 'versatility'.
      const powerParams = { ...state.draft.powerParams }
      delete powerParams['versatility']
      return { draft: { ...state.draft, versatilityChoice: choice, powerParams } }
    }),

  // Trocar o poder da instância zera as sub-escolhas (sub-escolha de outro poder nunca
  // sobrevive à troca); null remove a entrada da fonte.
  setParanormalPowerChoice: (sourceKey, powerId) =>
    editDraft(state => {
      const choices = { ...state.draft.paranormalPowerChoices }
      if (powerId === null) delete choices[sourceKey]
      else choices[sourceKey] = { powerId }
      return { draft: { ...state.draft, paranormalPowerChoices: choices } }
    }),

  setParanormalSubChoice: (sourceKey, sub) =>
    editDraft(state => {
      const current = state.draft.paranormalPowerChoices[sourceKey]
      if (!current) return {}
      return {
        draft: {
          ...state.draft,
          paranormalPowerChoices: { ...state.draft.paranormalPowerChoices, [sourceKey]: { ...current, ...sub } },
        },
      }
    }),

  setAffinityElement: (element) =>
    editDraft(state => ({ draft: { ...state.draft, affinityElement: element } })),

  updateDraft: (partial) =>
    editDraft(state => ({ draft: { ...state.draft, ...partial } })),

  // Avança mesmo com o passo atual incompleto: a ordem de preenchimento é do jogador, e a
  // cobrança das pendências acontece só no fim (ver getMissingSteps e o gate da Revisão).
  nextStep: () => {
    const idx = WIZARD_STEPS.indexOf(get().currentStep)
    if (idx < WIZARD_STEPS.length - 1) moveTo(WIZARD_STEPS[idx + 1], false)
  },

  prevStep: () => {
    const idx = WIZARD_STEPS.indexOf(get().currentStep)
    if (idx > 0) moveTo(WIZARD_STEPS[idx - 1], false)
  },

  // Navegação livre: qualquer etapa, em qualquer ordem, completa ou não. O jogador escolhe por onde
  // começar, e a Revisão é quem cobra o que ficou pendente. A navegação já grava o draft inteiro.
  goToStep: (step, options) => {
    const returnToReview = options?.fromReview === true && step !== 'review'
    if (!(CREATOR_STEPS as readonly string[]).includes(step)) return
    if (step === get().currentStep) return set({ returnToReview, ready: false })
    moveTo(step, returnToReview)
  },

  reset: () => {
    flushAutosave()
    const state = get()
    const library = shouldPersist(state)
      ? persistCurrent(state.currentId, state.draft, state.currentStep).library
      : state.library
    set({ view: 'gallery', library, currentId: null, ready: false })
    useAppStore.getState().setActiveSystem(null)
  },

  // "Concluir ficha": grava a ficha e fica no criador, na Ficha pronta.
  conclude: () => {
    flushAutosave()
    const state = get()
    if (!shouldPersist(state)) return set({ ready: true, returnToReview: false })
    const { id, library } = persistCurrent(state.currentId, state.draft, state.currentStep)
    set({ currentId: id, library, ready: true, returnToReview: false })
  },

  importDraft: (draft) => {
    flushAutosave()
    // Ficha importada vira uma nova ficha da biblioteca, retomada na 1ª etapa pendente
    const step = getResumeStep(draft)
    const { id, library } = persistCurrent(newId(), draft, step)
    set({ view: 'wizard', draft, currentStep: step, currentId: id, library, returnToReview: false, ready: false })
  },

  restoreCharacters: (drafts) => {
    if (drafts.length === 0) return
    flushAutosave()
    let library = get().library
    for (const draft of drafts) {
      library = saveCharacterEntry({ id: newId(), updatedAt: Date.now(), step: getResumeStep(draft), draft })
    }
    set({ library })
  },

  reloadLibrary: () => set({ library: loadLibrary() }),
}))

// Fechar a aba (ou sair dela, no celular) durante a espera não perde o último clique.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushAutosave)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAutosave()
  })
}
