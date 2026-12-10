import { getEffectivePeLimit } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { OVERLOAD_DEFENSE_PENALTY, OVERLOAD_SPEED_PENALTY_METERS } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getConditionalDefenseBonuses, isDodgeCondition } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { PrintEntry, PrintGrid } from '../../../../core/ui/print/PrintBlocks'
import { PrintBlank, PrintField, PrintStat } from '../../../../core/ui/print/PrintNumbers'
import type { PrintableSheetView } from '../usePrintableSheetView'

/** O deslocamento padrão (p. 89), que a sobrecarga reduz. */
const BASE_SPEED_METERS = 9

/**
 * A página 1 embaixo do pentágono, como na Ficha de Agente: a origem e a classe, o NEX, os PE por
 * rodada e o deslocamento, os PV, PE e Sanidade com a linha "Atuais" para o lápis, a Defesa com a
 * conta, a reação de defesa e o resumo das resistências.
 */
export function AgentStats({ view }: { view: PrintableSheetView }) {
  const { draft, cls, origin, trilha, stats, load, defenseReactions, resistances } = view
  // O bônus da esquiva (Campo Protetor) já está somado nela, na linha da reação.
  const conditionalDefense = getConditionalDefenseBonuses(draft).filter(d => !(defenseReactions.dodge && isDodgeCondition(d.condition)))
  const reactions = [
    defenseReactions.dodge && `esquiva: ${defenseReactions.dodge.total}`,
    defenseReactions.block && `bloqueio: ${defenseReactions.block.total} RD`,
  ].filter(Boolean).join(', ')
  const speed = BASE_SPEED_METERS - (load.overloaded ? OVERLOAD_SPEED_PENALTY_METERS : 0)

  return (
    <div className="grid gap-2">
      <PrintField label="Origem" value={origin?.name} />
      <PrintField label="Classe" value={trilha ? `${cls.name} (${trilha.name})` : cls.name} />
      <PrintGrid cols={3}>
        <PrintStat label="NEX" value={`${draft.nex}%`} />
        <PrintStat label="PE / Rodada" value={getEffectivePeLimit(draft)} />
        <PrintStat label="Desl." value={`${speed}m`} />
      </PrintGrid>
      <PrintGrid cols={2}>
        <PrintStat label="PV · Pontos de Vida" value={stats.hp} fill="Atuais" />
        <PrintStat label="PE · Pontos de Esforço" value={stats.pe} fill="Atuais" />
        <PrintStat
          label="Defesa"
          value={stats.defense}
          note={
            <>
              = 10 + AGI + Equip. + Outros
              {load.overloaded && (
                <span className="block font-semibold text-print-ink">Sobrecarregado: −{OVERLOAD_DEFENSE_PENALTY} já aplicado.</span>
              )}
              {conditionalDefense.map((d, i) => (
                <span key={i} className="block">
                  +{d.value}{d.appliesToResistanceTests && ' (e em resist.)'} {d.condition} — {d.source}.
                </span>
              ))}
            </>
          }
        />
        <PrintStat label="SAN · Sanidade" value={stats.sanity} fill="Atuais" />
      </PrintGrid>
      <PrintEntry term="1 reação:">{reactions || '—'}</PrintEntry>
      <PrintEntry term="Resistências:">{resistances.summary || <PrintBlank size="long" />}</PrintEntry>
    </div>
  )
}
