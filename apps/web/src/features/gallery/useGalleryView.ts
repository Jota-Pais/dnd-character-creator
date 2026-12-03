import { useMemo, useState } from 'react'
import { useAppStore } from '../../core/stores/appStore'
import { useDisclosure } from '../../core/ui/navigation/useDisclosure'
import { readJsonFile } from '../../core/utils/download'
import { loadPlayState } from '../../systems/dnd5e/storage/playStorage'
import { exportCharacter as exportDnd, importCharacter as importDnd } from '../../systems/dnd5e/storage/storage'
import { useCharacterStore as useDndStore } from '../../systems/dnd5e/stores/characterStore'
import { exportCharacter as exportOrdem, importCharacter as importOrdem } from '../../systems/ordem/storage/storage'
import { useOrdemStore } from '../../systems/ordem/stores/characterStore'
import { SYSTEMS } from '../../systems/registry'
import type { IRpgSystem } from '../../systems/system'
import { filterByName, groupGalleryCharacters, type GalleryEntry, type GalleryGroup, type GroupBy, type SortBy } from './galleryGrouping'
import { formatRestoreResult, getLatestChangeAt, isBackupFile, parseBackupFile, planRestore } from './libraryBackup'

/** Os sistemas da galeria, na ordem da lista e da folha "Novo personagem". */
export const GALLERY_SYSTEM_IDS = ['dnd5e', 'ordem'] as const
export type GallerySystemId = (typeof GALLERY_SYSTEM_IDS)[number]

/** A partir de quantas fichas a busca, o agrupar e o ordenar aparecem (atrás do "Filtrar"). */
export const FILTER_FROM = 6

/** O nome da ficha que ainda não tem nome. */
export const UNNAMED = 'Sem nome'

export const INVALID_FILE = 'Arquivo inválido: não parece uma ficha exportada nem a cópia de todas as fichas.'

/** Uma ficha da galeria, com o que a tela mostra já resolvido: agrupar, ordenar e buscar não recalculam nada. */
export type GalleryRow = {
  /** Única entre os dois sistemas. */
  key: string
  id: string
  systemId: GallerySystemId
  system: IRpgSystem
  entry: GalleryEntry
  /** "Humano · Guerreiro · nível 1", "Combatente · NEX 5%". */
  summary: string
  /** O sistema tem jogo e a ficha pode ir para ele (contrato `play`): a ação principal é "Jogar". */
  playable: boolean
}

/** As fichas de um sistema, já filtradas e agrupadas. */
export type GallerySection = {
  systemId: GallerySystemId
  system: IRpgSystem
  groups: GalleryGroup<GalleryRow>[]
}

/** O resultado da última ação que fica à vista (a cópia restaurada, o arquivo recusado, a ficha excluída). */
export type GalleryStatus = { text: string; error: boolean }

const readEntry = (row: GalleryRow) => row.entry

function toRow(systemId: GallerySystemId, char: { id: string; updatedAt: number; draft: { name?: string } }): GalleryRow {
  const system = SYSTEMS[systemId]
  return {
    key: `${systemId}:${char.id}`,
    id: char.id,
    systemId,
    system,
    entry: { name: char.draft.name?.trim() || UNNAMED, updatedAt: char.updatedAt, facets: system.getGalleryFacets(char.draft) },
    summary: system.formatSummary(char.draft),
    playable: system.play?.canPlay(char.draft) ?? false,
  }
}

/** O store do sistema da ficha. As ações dos dois têm a mesma forma; as bibliotecas, não. */
const storeOf = (systemId: GallerySystemId) => (systemId === 'dnd5e' ? useDndStore.getState() : useOrdemStore.getState())

/**
 * A galeria sem a tela: as fichas dos dois sistemas, o filtro, o importar e as ações de cada ficha.
 * Cada ação passa ao store do sistema da ficha e, quando a ficha abre (continuar, editar, jogar,
 * imprimir), à tela dele.
 *
 * O filtro só existe a partir de `FILTER_FROM` fichas e só vale com o "Filtrar" aberto: fechado, a
 * lista é a de sempre (por sistema, a editada por último primeiro), sem estado escondido. Fechar o
 * "Filtrar" o limpa.
 */
export function useGalleryView() {
  const setActiveSystem = useAppStore(s => s.setActiveSystem)
  // As bibliotecas dos dois sistemas: criar, duplicar, excluir e importar mudam o `library` do
  // store, e a galeria se redesenha sem estado próprio das fichas.
  const dndLibrary = useDndStore(s => s.library)
  const ordemLibrary = useOrdemStore(s => s.library)

  const [query, setQuery] = useState('')
  const [groupBy, setGroupBy] = useState<GroupBy>('system')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const disclosure = useDisclosure()
  const [status, setStatus] = useState<GalleryStatus | null>(null)
  // Muda a cada resultado, mesmo com a mesma frase (a mesma cópia importada duas vezes).
  const [statusTurn, setStatusTurn] = useState(0)

  const rows = useMemo(
    () => ({ dnd5e: dndLibrary.map(char => toRow('dnd5e', char)), ordem: ordemLibrary.map(char => toRow('ordem', char)) }),
    [dndLibrary, ordemLibrary],
  )
  // O lembrete de cópia: a última mudança nas fichas e nos estados de jogo.
  const latestChangeAt = useMemo(() => getLatestChangeAt(dndLibrary, ordemLibrary), [dndLibrary, ordemLibrary])

  const total = rows.dnd5e.length + rows.ordem.length
  const filterAvailable = total >= FILTER_FROM
  const filtering = filterAvailable && disclosure.open
  const activeQuery = filtering ? query : ''

  const sections: GallerySection[] = GALLERY_SYSTEM_IDS.map(systemId => ({
    systemId,
    system: SYSTEMS[systemId],
    groups: groupGalleryCharacters(
      filterByName(rows[systemId], activeQuery, readEntry),
      readEntry,
      filtering ? groupBy : 'system',
      filtering ? sortBy : 'recent',
    ),
  })).filter(section => section.groups.length > 0)
  const visible = sections.flatMap(section => section.groups.flatMap(group => group.items))

  function showStatus(text: string, error = false) {
    setStatus({ text, error })
    setStatusTurn(turn => turn + 1)
  }

  function toggleFilter() {
    if (disclosure.open) {
      setQuery('')
      setGroupBy('system')
      setSortBy('recent')
    }
    disclosure.toggle()
  }

  /**
   * O arquivo escolhido no "Importar ficha": a cópia de todas as fichas entra na galeria, que continua
   * aberta; a ficha de um sistema abre no criador dele.
   */
  async function importFile(file: File) {
    setStatus(null)
    const raw = await readJsonFile(file)
    if (isBackupFile(raw)) {
      const contents = parseBackupFile(raw)
      if (!contents) {
        showStatus(INVALID_FILE, true)
        return
      }
      const plan = planRestore(contents, {
        dnd5e: useDndStore.getState().library,
        ordem: useOrdemStore.getState().library,
        playStateOf: loadPlayState,
      })
      useDndStore.getState().restoreCharacters(plan.dnd5e)
      useOrdemStore.getState().restoreCharacters(plan.ordem)
      showStatus(formatRestoreResult(plan))
      return
    }

    const dnd = await importDnd(file)
    if (dnd) {
      useDndStore.getState().importDraft(dnd.draft, dnd.playState)
      setActiveSystem('dnd5e')
      return
    }
    const ordemDraft = await importOrdem(file)
    if (ordemDraft) {
      useOrdemStore.getState().importDraft(ordemDraft)
      setActiveSystem('ordem')
      return
    }
    showStatus(INVALID_FILE, true)
  }

  const named = (row: GalleryRow) => row.entry.name !== UNNAMED

  const actions = {
    play(row: GalleryRow) {
      row.system.play?.startPlay(row.id)
      setActiveSystem(row.systemId)
    },
    /** "Continuar": a ficha abre na etapa em que parou. */
    resume(row: GalleryRow) {
      storeOf(row.systemId).openCharacter(row.id)
      setActiveSystem(row.systemId)
    },
    /** "Editar ficha": a Revisão, de onde o "Alterar" leva a cada etapa (docs/ux/fluxos.md, F4). */
    edit(row: GalleryRow) {
      storeOf(row.systemId).openCharacter(row.id, 'review')
      setActiveSystem(row.systemId)
    },
    print(row: GalleryRow) {
      storeOf(row.systemId).printCharacter(row.id)
      setActiveSystem(row.systemId)
    },
    duplicate(row: GalleryRow) {
      storeOf(row.systemId).duplicateCharacter(row.id)
      showStatus(named(row) ? `Cópia de ${row.entry.name} criada.` : 'Cópia criada.')
    },
    exportOne(row: GalleryRow) {
      if (row.systemId === 'dnd5e') {
        const char = useDndStore.getState().library.find(c => c.id === row.id)
        if (char) exportDnd(char.draft, char.id)
      } else {
        const char = useOrdemStore.getState().library.find(c => c.id === row.id)
        if (char) exportOrdem(char.draft)
      }
    },
    remove(row: GalleryRow) {
      storeOf(row.systemId).deleteCharacter(row.id)
      showStatus(named(row) ? `Ficha de ${row.entry.name} excluída.` : 'Ficha excluída.')
    },
    create(systemId: GallerySystemId) {
      storeOf(systemId).newCharacter()
      setActiveSystem(systemId)
    },
  }

  /** A ficha que fica no lugar da excluída: a seguinte na lista, ou a anterior, se ela era a última. */
  function neighborOf(row: GalleryRow): string | null {
    const at = visible.findIndex(other => other.key === row.key)
    return (visible[at + 1] ?? visible[at - 1])?.key ?? null
  }

  return {
    total,
    sections,
    /** O cabeçalho de cada sistema só aparece quando os dois têm fichas. */
    showSystemHeaders: rows.dnd5e.length > 0 && rows.ordem.length > 0,
    /** Quantas fichas a lista mostra, com o filtro. */
    shown: visible.length,
    filter: {
      available: filterAvailable,
      query: activeQuery,
      setQuery,
      groupBy,
      setGroupBy,
      sortBy,
      setSortBy,
      button: { ...disclosure.button, onClick: toggleFilter },
      panel: disclosure.panel,
    },
    status,
    statusTurn,
    importFile,
    actions,
    neighborOf,
    latestChangeAt,
  }
}

export type GalleryView = ReturnType<typeof useGalleryView>
