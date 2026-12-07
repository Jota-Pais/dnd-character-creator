import {
  getPactSlotsAvailable, getSpellSlotsAvailable, recoverPactSlot, recoverSpellSlot, spendPactSlot, spendSpellSlot,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { Card } from '../../../../core/ui/content/Card'
import { Section } from '../../../../core/ui/content/Section'
import { UsesTrack } from '../../../../core/ui/content/UsesTrack'
import { ordinal } from '../playFormat'
import type { PlayTabProps } from '../usePlayView'

/** Uma linha de espaços: o nível à vista e as bolinhas, com o saldo no nome do grupo. */
function SlotRow({ level, track, total, available, onSpend, onRecover }: {
  level: number
  track: string
  total: number
  available: number
  onSpend: () => void
  onRecover: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-line py-1 last:border-b-0">
      <span className="font-sans text-body text-ink">{ordinal(level)} nível</span>
      <UsesTrack label={track} total={total} available={available} onSpend={onSpend} onRecover={onRecover} />
    </div>
  )
}

/**
 * Os espaços de magia (o pool da Conjuração, por nível) e os da Magia de Pacto, à parte, como
 * bolinhas: o "Conjurar" gasta sozinho, e o toque na bolinha corrige — cheia gasta, vazia recupera,
 * cada toque um passo do desfazer.
 */
export function SpellSlots({ view }: { view: PlayTabProps }) {
  const { state, sheet, run } = view
  const available = getSpellSlotsAvailable(state, sheet)
  const levels = sheet.spellSlots.map((max, i) => ({ level: i + 1, max })).filter(s => s.max > 0)
  const pact = sheet.pactSlots && sheet.pactSlots.slots > 0 ? sheet.pactSlots : null
  return (
    <div className="grid gap-6">
      {levels.length > 0 && (
        <Section title="Espaços de magia">
          <Card list>
            {levels.map(({ level, max }) => (
              <SlotRow
                key={level}
                level={level}
                track={`Espaço de ${ordinal(level)} nível`}
                total={max}
                available={available[level - 1]}
                onSpend={() => run((st, sh) => spendSpellSlot(st, sh, level))}
                onRecover={() => run((st, sh) => recoverSpellSlot(st, sh, level))}
              />
            ))}
          </Card>
          <p className="font-sans text-meta text-ink-faint">Voltam no descanso longo.</p>
        </Section>
      )}
      {pact && (
        <Section title="Magia de Pacto">
          <Card list>
            <SlotRow
              level={pact.slotLevel}
              track={`Espaço de Pacto (${ordinal(pact.slotLevel)} nível)`}
              total={pact.slots}
              available={getPactSlotsAvailable(state, sheet)}
              onSpend={() => run((st, sh) => spendPactSlot(st, sh))}
              onRecover={() => run((st, sh) => recoverPactSlot(st, sh))}
            />
          </Card>
          <p className="font-sans text-meta text-ink-faint">Voltam no descanso curto ou longo.</p>
        </Section>
      )}
      <p className="font-sans text-meta text-ink-faint">O Conjurar gasta o espaço sozinho; o toque na bolinha corrige.</p>
    </div>
  )
}
