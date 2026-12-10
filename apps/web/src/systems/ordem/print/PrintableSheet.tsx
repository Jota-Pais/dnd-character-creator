import { PrintGrid } from '../../../core/ui/print/PrintBlocks'
import { PrintHeader, PrintLayout } from '../../../core/ui/print/PrintLayout'
import { PrintBlank, PrintField } from '../../../core/ui/print/PrintNumbers'
import { AbilitiesSection } from './sections/AbilitiesSection'
import { AgentStats } from './sections/AgentStats'
import { AttacksSection } from './sections/AttacksSection'
import { AttributesSection } from './sections/AttributesSection'
import { ExplosivesSection } from './sections/ExplosivesSection'
import { InventorySection } from './sections/InventorySection'
import { ResistancesSection } from './sections/ResistancesSection'
import { RitualsSection } from './sections/RitualsSection'
import { SkillsSection } from './sections/SkillsSection'
import { usePrintableSheetView } from './usePrintableSheetView'

/**
 * A ficha impressa do Ordem, no arranjo da Ficha de Agente oficial (F23, sem a arte), em duas
 * páginas, com as peças do núcleo (core/ui/print):
 * 1. o cabeçalho, os atributos no pentágono, a origem, a classe, os números de combate, as perícias e
 *    os ataques;
 * 2. as habilidades e os poderes, as resistências, os rituais com a DT e o inventário.
 *
 * A página 1 reserva uma folha inteira (o `.page-break` do index.css): a 2 começa na folha seguinte,
 * e, se a 1 transbordar (muitos ataques), continua logo depois, sem uma folha quase em branco. Por
 * isso o cabeçalho mora dentro da página 1, e não no `header` do `PrintLayout`, que ficaria fora da
 * folha reservada e empurraria a página 2 para baixo do topo da folha seguinte.
 */
export function PrintableSheet() {
  const view = usePrintableSheetView()
  if (!view) return null
  const { draft } = view
  return (
    <PrintLayout header={null}>
      <div className="page-break">
        <PrintHeader
          name={
            draft.name.trim() || (
              <>
                <span className="sr-only">Sem nome</span>
                <PrintBlank size="long" />
              </>
            )
          }
          emblem="sigil"
          system="Ordem Paranormal"
          aside={
            <>
              <p className="text-sheet-label uppercase text-print-muted">Ficha de Agente</p>
              <PrintField label="Jogador" className="w-40" />
            </>
          }
        />
        <div className="mt-4 grid gap-3">
          <PrintGrid cols={2} className="items-start gap-x-4">
            <div className="grid gap-3">
              <AttributesSection attributes={view.attributes} />
              <AgentStats view={view} />
            </div>
            <SkillsSection draft={draft} />
          </PrintGrid>
          <AttacksSection draft={draft} />
          <ExplosivesSection draft={draft} />
        </div>
      </div>
      <AbilitiesSection view={view} />
      <ResistancesSection resistances={view.resistances} />
      <RitualsSection view={view} />
      <InventorySection view={view} />
    </PrintLayout>
  )
}
