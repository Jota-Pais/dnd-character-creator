import type { ReactNode } from 'react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import { getCurse } from '@rpg/rules/systems/ordem/utils/curseUtils'
import { formatAccessorySkills, formatKitSkill, getDraftInstanceCategory, getInstanceLabel } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getModification } from '@rpg/rules/systems/ordem/utils/modificationUtils'
import { getCategoryLimit, getPatente } from '@rpg/rules/systems/ordem/utils/patenteUtils'
import { getEffectiveCreditLimit, resolveDtInText } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { PrintEntry, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTable, type PrintColumn } from '../../../../core/ui/print/PrintLists'
import type { EquipmentUnit, PrintableSheetView } from '../usePrintableSheetView'

/**
 * O item com a largura de escrita, e a Categoria e os Espaços estreitos, com uma largura mínima: o
 * item fica com quase toda a largura da tabela, e no inventário vazio ele ainda tem onde escrever.
 */
const COLUMNS: readonly PrintColumn[] = [
  { label: 'Item', minWidth: 'wide' },
  { label: 'Categoria', align: 'center', minWidth: 'narrow' },
  { label: 'Espaços', align: 'center', minWidth: 'narrow' },
]

/** A categoria em algarismo romano, como o livro a escreve (a 0 fica 0). */
const CATEGORY = ['0', 'I', 'II', 'III', 'IV']

/** A tabela tem pelo menos três linhas: as que faltam ficam em branco, para o que o agente ganhar na missão. */
const MIN_ROWS = 3

/** A linha de um item: o nome, as perícias do acessório, o kit, as modificações e as maldições, e o texto, com a DT resolvida. */
function itemRow(draft: OrdemCharacterDraft, { uid, item }: EquipmentUnit): ReactNode[] {
  const mods = (draft.equipmentModifications[uid] ?? []).map(id => getModification(id)?.name).filter(Boolean)
  const curses = (draft.equipmentCurses[uid] ?? []).map(id => getCurse(id)?.name).filter(Boolean)
  const extras = [
    formatAccessorySkills(draft, uid),
    formatKitSkill(draft, uid),
    mods.length > 0 && `Mods: ${mods.join(', ')}`,
    curses.length > 0 && `Maldições: ${curses.join(', ')}`,
  ].filter(Boolean)
  return [
    <>
      <strong className="font-semibold">{getInstanceLabel(draft, uid)}</strong>
      {extras.map((extra, i) => (
        <span key={i} className="text-print-muted"> · {extra}</span>
      ))}
      {item.description && <span className="block text-sheet-small text-print-muted">{resolveDtInText(draft, item.description)}</span>}
    </>,
    CATEGORY[getDraftInstanceCategory(draft, uid)],
    String(item.spaces),
  ]
}

/**
 * O inventário da Ficha de Agente: os Pontos de Prestígio, a patente, o limite de itens por
 * categoria, o limite de crédito e a carga, e uma linha por item, com as linhas em branco. É uma
 * seção curta (a patente limita os itens), e não se parte: partida, a última linha podia ir sozinha
 * para uma folha nova.
 */
export function InventorySection({ view }: { view: PrintableSheetView }) {
  const { draft, load, equipmentUnits } = view
  const patente = getPatente(draft.patente)
  const credit = getEffectiveCreditLimit(draft)
  const itemLimits = [1, 2, 3, 4].map(category => `${CATEGORY[category]}: ${getCategoryLimit(patente, category) || '—'}`).join(' · ')
  return (
    <PrintSection title="Inventário">
      <div className="flex flex-wrap gap-x-4 gap-y-0.5">
        <PrintEntry term="Pontos de Prestígio:">{String(patente.pp)}</PrintEntry>
        <PrintEntry term="Patente:">{patente.name}</PrintEntry>
        <PrintEntry term="Limite de Itens:">{itemLimits}</PrintEntry>
        <PrintEntry term="Limite de Crédito:">
          {credit.level}
          {credit.source && <span className="text-print-muted"> ({credit.source})</span>}
        </PrintEntry>
        <PrintEntry term="Carga:">
          {load.spaces}/{load.capacity}
          {load.overloaded && <strong className="font-semibold"> · SOBRECARREGADO</strong>}
        </PrintEntry>
      </div>
      <PrintTable className="mt-1.5" columns={COLUMNS} rows={equipmentUnits.map(unit => itemRow(draft, unit))} minRows={MIN_ROWS} />
    </PrintSection>
  )
}
