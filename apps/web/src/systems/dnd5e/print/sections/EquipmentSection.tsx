import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getBackground } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getStartingMoney, describeStartingMoneySource, formatCoins } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import { getStartingInventory } from '@rpg/rules/systems/dnd5e/utils/sheetModel'
import { LabeledLine } from '../sheetParts'
import type { PrintSheet } from '../printSheet'

/** O dinheiro, com de onde ele vem, e o inventário inicial (o da classe ou as compras, e o do antecedente). */
export function EquipmentSection({ sheet }: { sheet: PrintSheet }) {
  const { draft } = sheet
  const background = draft.background ? getBackground(draft.background) : undefined
  const money = getStartingMoney(draft.equipment, background?.equipment.goldPo ?? 0)
  const moneySource = describeStartingMoneySource(money)
  const inventory = getStartingInventory(draft).map(item => item.label)
  return (
    <PrintSection title="Equipamento & Inventário">
      <LabeledLine label="Dinheiro">
        <strong className="font-semibold">{formatCoins(money.totalCopper)}</strong>
        {moneySource && <span className="text-print-muted"> ({moneySource})</span>}
      </LabeledLine>
      <p className="mt-0.5">{inventory.length > 0 ? inventory.join(' · ') : '—'}</p>
    </PrintSection>
  )
}
