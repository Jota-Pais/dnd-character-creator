import { create } from 'zustand'
import type { OrdemAttributes, OrdemCharacterDraft, ParanormalPowerChoice, ParanormalSourceKey, WizardStep } from '@rpg/rules/systems/ordem/types/character'
import type { ParanormalElement } from '@rpg/rules/systems/ordem/types/ritual'
import { WIZARD_STEPS, EMPTY_DRAFT } from '@rpg/rules/systems/ordem/types/character'
import { loadLibrary, saveCharacterEntry, deleteCharacterEntry, newId, type SavedCharacter } from '../storage/storage'
import { getFirstIncompleteStep } from '@rpg/rules/systems/ordem/utils/draftValidation'
import { useAppStore } from '../../../core/stores/appStore'

const initialLibrary = loadLibrary()

export type AppView = 'gallery' | 'wizard' | 'print'

type CharacterStore = {
  view: AppView
  library: SavedCharacter[]
  currentId: string | null
  currentStep: WizardStep
  draft: OrdemCharacterDraft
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

  nextStep: () => void
  prevStep: () => void
  goToStep: (step: WizardStep) => void
  reset: () => void
  importDraft: (draft: OrdemCharacterDraft) => void
  /** As fichas de uma cópia de segurança (libraryBackup): fichas novas, com a galeria aberta. */
  restoreCharacters: (drafts: OrdemCharacterDraft[]) => void
  /**
   * Relê a biblioteca do aparelho: a sincronização gravou nela o que veio do servidor. Não mexe na
   * ficha aberta, na etapa nem na tela.
   */
  reloadLibrary: () => void
}

function persistCurrent(currentId: string | null, draft: OrdemCharacterDraft, step: WizardStep): { id: string; library: SavedCharacter[] } {
  const id = currentId ?? newId()
  const library = saveCharacterEntry({ id, updatedAt: Date.now(), step, draft })
  return { id, library }
}

export const useOrdemStore = create<CharacterStore>((set, get) => ({
  view: initialLibrary.length > 0 ? 'gallery' : 'wizard',
  library: initialLibrary,
  currentId: initialLibrary.length > 0 ? null : newId(),
  currentStep: 'name',
  draft: { ...EMPTY_DRAFT },
  printFrom: 'wizard',

  newCharacter: () =>
    set({ view: 'wizard', currentId: newId(), currentStep: 'name', draft: { ...EMPTY_DRAFT } }),

  openCharacter: (id, step) =>
    set(state => {
      const char = state.library.find(c => c.id === id)
      if (!char) return {}
      return { view: 'wizard', currentId: id, currentStep: step ?? char.step, draft: char.draft }
    }),

  duplicateCharacter: (id) =>
    set(state => {
      const char = state.library.find(c => c.id === id)
      if (!char) return {}
      const copy = structuredClone(char.draft)
      copy.name = `${copy.name} (cópia)`.trim()
      const library = saveCharacterEntry({ id: newId(), updatedAt: Date.now(), step: char.step, draft: copy })
      return { library }
    }),

  deleteCharacter: (id) =>
    set(state => {
      const library = deleteCharacterEntry(id)
      return { library, currentId: state.currentId === id ? null : state.currentId }
    }),

  goToGallery: () => {
    set(state => {
      if (state.draft.name.trim()) {
        const { library } = persistCurrent(state.currentId, state.draft, state.currentStep)
        return { view: 'gallery', library }
      }
      return { view: 'gallery' }
    })
    // Sai para a galeria GLOBAL unificada (os dois sistemas juntos), não a galeria interna.
    useAppStore.getState().setActiveSystem(null)
  },

  goToPrint: () => set({ view: 'print', printFrom: 'wizard' }),

  printCharacter: (id) =>
    set(state => {
      const char = state.library.find(c => c.id === id)
      if (!char) return {}
      return { view: 'print', printFrom: 'gallery', currentId: id, currentStep: char.step, draft: char.draft }
    }),

  exitPrint: () => {
    if (get().printFrom === 'wizard') {
      set({ view: 'wizard' })
      return
    }
    // Vinda da galeria, a impressão volta a ela. A ficha não mudou: nada a regravar.
    set({ view: 'gallery', currentId: null, printFrom: 'wizard' })
    useAppStore.getState().setActiveSystem(null)
  },

  setName: (name) => set(state => ({ draft: { ...state.draft, name } })),

  setNex: (nex) => set(state => ({ draft: { ...state.draft, nex } })),

  setAttribute: (attribute, value) =>
    set(state => ({
      draft: { ...state.draft, attributes: { ...state.draft.attributes, [attribute]: value } },
    })),

  setOrigin: (originId) =>
    set(state => ({
      draft: { ...state.draft, origin: originId, originGmSkillChoices: [] },
    })),

  setOriginGmSkillChoices: (skillIds) =>
    set(state => ({ draft: { ...state.draft, originGmSkillChoices: skillIds } })),

  setClass: (classId) =>
    set(state => ({
      draft: {
        ...state.draft,
        class: classId,
        classChoiceGroupPicks: [],
        classFreeSkillChoices: [],
        // Perito é habilidade do Especialista — trocar de classe descarta as perícias escolhidas.
        expertSkillChoices: [],
        trilha: null,
        powerChoices: [],
        attributeIncreaseChoices: [],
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
    set(state => {
      const picks = [...state.draft.classChoiceGroupPicks]
      picks[groupIndex] = skillId
      return { draft: { ...state.draft, classChoiceGroupPicks: picks } }
    }),

  setFreeSkillChoices: (skillIds) =>
    set(state => ({ draft: { ...state.draft, classFreeSkillChoices: skillIds } })),

  setTrilha: (trilhaId) =>
    set(state => ({ draft: { ...state.draft, trilha: trilhaId } })),

  setPowerChoice: (slotIndex, powerId) =>
    set(state => {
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
    set(state => {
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
    set(state => {
      const choices = [...state.draft.attributeIncreaseChoices]
      choices[slotIndex] = attribute
      return { draft: { ...state.draft, attributeIncreaseChoices: choices } }
    }),

  setSkillGradeChoice: (slotIndex, skillIds) =>
    set(state => {
      const choices = [...state.draft.skillGradeChoices]
      choices[slotIndex] = skillIds
      return { draft: { ...state.draft, skillGradeChoices: choices } }
    }),

  setVersatilityChoice: (choice) =>
    set(state => {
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
    set(state => {
      const choices = { ...state.draft.paranormalPowerChoices }
      if (powerId === null) delete choices[sourceKey]
      else choices[sourceKey] = { powerId }
      return { draft: { ...state.draft, paranormalPowerChoices: choices } }
    }),

  setParanormalSubChoice: (sourceKey, sub) =>
    set(state => {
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
    set(state => ({ draft: { ...state.draft, affinityElement: element } })),

  updateDraft: (partial) =>
    set(state => ({ draft: { ...state.draft, ...partial } })),

  // Avança mesmo com o passo atual incompleto: a ordem de preenchimento é do jogador, e a
  // cobrança das pendências acontece só no fim (ver getMissingSteps e o gate da Revisão).
  nextStep: () => {
    const { currentStep, draft, currentId } = get()
    const idx = WIZARD_STEPS.indexOf(currentStep)
    if (idx < WIZARD_STEPS.length - 1) {
      const next = WIZARD_STEPS[idx + 1]
      const { id, library } = persistCurrent(currentId, draft, next)
      set({ currentStep: next, currentId: id, library })
    }
  },

  prevStep: () => {
    const { currentStep, draft, currentId } = get()
    const idx = WIZARD_STEPS.indexOf(currentStep)
    if (idx > 0) {
      const prev = WIZARD_STEPS[idx - 1]
      const { id, library } = persistCurrent(currentId, draft, prev)
      set({ currentStep: prev, currentId: id, library })
    }
  },

  // Navegação livre pelo stepper: qualquer etapa, em qualquer ordem, completa ou não —
  // o jogador escolhe por onde começar; a Revisão é quem cobra o que ficou pendente.
  goToStep: (step) => {
    const { currentStep, draft, currentId } = get()
    const targetIdx = WIZARD_STEPS.indexOf(step)
    if (targetIdx < 0 || step === currentStep) return
    const { id, library } = persistCurrent(currentId, draft, step)
    set({ currentStep: step, currentId: id, library })
  },

  reset: () => {
    const { currentId, draft, currentStep } = get()
    const library = draft.name.trim()
      ? persistCurrent(currentId, draft, currentStep).library
      : get().library
    set({ view: 'gallery', library, currentId: null })
    useAppStore.getState().setActiveSystem(null)
  },

  importDraft: (draft) => {
    const step = getFirstIncompleteStep(draft)
    const { id, library } = persistCurrent(newId(), draft, step)
    set({ view: 'wizard', draft, currentStep: step, currentId: id, library })
  },

  restoreCharacters: (drafts) => {
    if (drafts.length === 0) return
    let library = get().library
    for (const draft of drafts) {
      library = saveCharacterEntry({ id: newId(), updatedAt: Date.now(), step: getFirstIncompleteStep(draft), draft })
    }
    set({ library })
  },

  reloadLibrary: () => set({ library: loadLibrary() }),
}))
