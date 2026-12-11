import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { roll, sequenceRoller } from '@rpg/rules/core/dice'
import { formatSigned } from '../../utils/formatSigned'
import { Button } from '../actions/Button'
import { FavoriteToggle } from '../actions/FavoriteToggle'
import { Badge } from '../content/Badge'
import { BreakdownList } from '../content/BreakdownList'
import { Card } from '../content/Card'
import { DiceResult, type DiceRoll } from '../content/DiceResult'
import { Meter } from '../content/Meter'
import { RollLine } from '../content/RollLine'
import { Stat } from '../content/Stat'
import { StatGrid } from '../content/StatGrid'
import { UsesTrack } from '../content/UsesTrack'
import { VitalMeter, type VitalFlash } from '../content/VitalMeter'
import { LiveRegion } from '../layers/LiveRegion'
import { CatalogGroup } from './CatalogGroup'

const ABILITIES = [
  ['Força', 16],
  ['Destreza', 12],
  ['Constituição', 15],
  ['Inteligência', 8],
  ['Sabedoria', 13],
  ['Carisma', 10],
] as const

function Uses() {
  const [rage, setRage] = useState(2)
  const [slots, setSlots] = useState(4)
  return (
    <div className="space-y-2">
      <UsesTrack label="Fúria" total={3} available={rage} onSpend={() => setRage(n => n - 1)} onRecover={() => setRage(n => n + 1)} />
      <UsesTrack label="Espaços de 1º nível" total={4} available={slots} onSpend={() => setSlots(n => n - 1)} onRecover={() => setSlots(n => n + 1)} />
    </div>
  )
}

/** Uma rolagem de verdade, pelo motor de dados; `faces` fixa o d20 para mostrar os naturais. */
function rollDemo(notation: string, label: string, faces?: number[]): DiceRoll {
  const record = roll(notation, faces ? { roller: sequenceRoller(faces) } : {})
  const isD20 = record.terms[0]?.term.sides === 20
  const natural = isD20 ? (record.terms[0].dice.find(die => die.kept)?.value ?? null) : null
  return { record, natural, copyText: `${label}: ${record.total} (${notation})`, naturalOneText: '1 natural: erra automaticamente (pág. 196).' }
}

function Dice() {
  const [current, setCurrent] = useState<DiceRoll | null>(null)
  const dc = 13
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setCurrent(rollDemo('1d20+5', 'Atletismo'))}>Rolar 1d20 +5</Button>
        <Button onClick={() => setCurrent(rollDemo('1d20+5', 'Atletismo', [20]))}>Um 20 natural</Button>
        <Button onClick={() => setCurrent(rollDemo('1d20+5', 'Atletismo', [1]))}>Um 1 natural</Button>
        <Button onClick={() => setCurrent(rollDemo('2d20kh1+5', 'Atletismo com vantagem'))}>Com vantagem</Button>
        <Button onClick={() => setCurrent(rollDemo('1d20-2', 'Furtividade'))}>Rolar 1d20 −2</Button>
        <Button onClick={() => setCurrent(rollDemo('1d8+3', 'Espada longa'))}>Dano 1d8 +3</Button>
        <Button onClick={() => setCurrent({ ...rollDemo('2d8+3', 'Espada longa, crítico'), prefix: 'Crítico: ' })}>Crítico 2d8 +3</Button>
      </div>
      <DiceResult roll={current}>
        {current?.natural != null && (
          <p data-passed={current.record.total >= dc || undefined} className="text-small text-danger data-passed:text-success">
            {current.record.total >= dc ? `Passou na CD ${dc}.` : `Não passou na CD ${dc}.`}
          </p>
        )}
      </DiceResult>
    </div>
  )
}

/** O PV do topo do jogo: o "−" e o "+" mudam o número, que acende e pulsa; encolhido, ele diminui. */
function Vital() {
  const [hp, setHp] = useState(9)
  const [flash, setFlash] = useState<VitalFlash | null>(null)
  const [compact, setCompact] = useState(false)
  const change = (delta: number) => {
    setHp(value => Math.min(20, Math.max(0, value + delta)))
    setFlash(old => ({ tone: delta < 0 ? 'danger' : 'success', key: (old?.key ?? 0) + 1 }))
  }
  return (
    <div className="space-y-2">
      <VitalMeter
        label="Pontos de vida"
        value={hp}
        max={20}
        unit="PV"
        band={hp <= 5 ? 'low' : hp <= 10 ? 'mid' : 'ok'}
        valueText={`${hp} de 20 PV`}
        flash={flash}
        compact={compact}
        aside={<span className="ml-1.5 text-small font-semibold text-info">+4 temp.</span>}
        actions={
          <>
            <Button aria-label="Registrar dano" icon={<Minus size={20} strokeWidth={1.75} />} onClick={() => change(-3)} />
            <Button aria-label="Registrar cura" icon={<Plus size={20} strokeWidth={1.75} />} onClick={() => change(3)} />
          </>
        }
      >
        {hp <= 5 && <span className="font-semibold text-danger">PV baixo</span>}
      </VitalMeter>
      <Button variant="ghost" onClick={() => setCompact(on => !on)}>{compact ? 'Topo inteiro' : 'Topo encolhido'}</Button>
    </div>
  )
}

/** O topo do jogo: o bloco tocável abre o "de onde vem" (aqui, só diz), com a linha do "era". */
function TappableStats() {
  const [opened, setOpened] = useState('')
  return (
    <div className="space-y-2">
      <StatGrid>
        <Stat label="CA" value={18} sub="era 16" onOpen={() => setOpened('a CA')} openLabel="Classe de Armadura 18, era 16: de onde vem" />
        <Stat label="Desloc." value="9 m" />
        <Stat label="Iniciativa" value={formatSigned(2)} onOpen={() => setOpened('a iniciativa')} openLabel="Iniciativa +2: ver o que rolar" />
        <Stat label="Percepção" value={13} sub="passiva" onOpen={() => setOpened('a Percepção passiva')} openLabel="Percepção passiva 13: de onde vem" />
      </StatGrid>
      <LiveRegion className="text-meta text-ink-faint">{opened && `Aqui abriria ${opened}.`}</LiveRegion>
    </div>
  )
}

function Lines() {
  const [favorite, setFavorite] = useState(true)
  const [opened, setOpened] = useState('')
  return (
    <div className="space-y-2">
      <Card list>
        <RollLine
          strong
          name="Espada longa"
          formula="+5 · 1d8 +3 cortante"
          sub="Toque para ver o que rolar e de onde vem"
          onOpen={() => setOpened('Espada longa')}
          end={<FavoriteToggle name="Espada longa" pressed={favorite} onPressedChange={setFavorite} />}
        />
        <RollLine
          name={
            <>
              Atletismo <Badge>proficiente</Badge>
            </>
          }
          formula="1d20 +5"
          onOpen={() => setOpened('Atletismo')}
        />
        <RollLine name="Sabedoria" formula="1d20 +1" />
      </Card>
      <p aria-live="polite" className="text-meta text-ink-faint">
        {opened && `Aqui abriria a receita: ${opened}.`}
      </p>
    </div>
  )
}

/** Os números (DESIGN.md, Conteúdo): o bloco, a barra, as bolinhas, o "de onde vem", os dados e a linha. */
export function ContentNumbers() {
  return (
    <>
      <CatalogGroup title="Stat e StatGrid">
        <div className="space-y-3">
          <StatGrid>
            <Stat label="PV" value={12} />
            <Stat label="CA" value={16} />
            <Stat label="Iniciativa" value={formatSigned(2)} />
            <Stat label="Desloc." value="9 m" />
          </StatGrid>
          <StatGrid columns={3}>
            {ABILITIES.map(([name, score]) => (
              <Stat key={name} label={`${name} ${score}`} value={formatSigned(Math.floor((score - 10) / 2))} />
            ))}
          </StatGrid>
          <TappableStats />
        </div>
      </CatalogGroup>
      <CatalogGroup title="VitalMeter">
        <Vital />
      </CatalogGroup>
      <CatalogGroup title="Meter: as três faixas">
        <div className="space-y-3">
          <Meter label="PV de Borin" value={20} max={20} valueText="20 de 20 PV" />
          <Meter label="PV de Lia" value={9} max={20} band="mid" valueText="9 de 20 PV" />
          <Meter label="PV de Tobias" value={4} max={20} band="low" valueText="4 de 20 PV" />
        </div>
      </CatalogGroup>
      <CatalogGroup title="UsesTrack">
        <Uses />
      </CatalogGroup>
      <CatalogGroup title="BreakdownList">
        <Card className="grid gap-4">
          <BreakdownList items={[{ label: 'Força', value: '+3' }, { label: 'Proficiência', value: '+2' }]} total={{ label: 'Ataque com a espada longa', value: '+5' }} />
          <BreakdownList
            items={[{ label: 'Espada longa', value: '1d8' }, { label: 'Força', value: '+3' }, { label: 'Bênção (de Lia)', value: '+1d4' }]}
            total={{ label: 'Dano', value: '1d8 +3 +1d4' }}
          />
        </Card>
      </CatalogGroup>
      <CatalogGroup title="DiceResult">
        <Dice />
      </CatalogGroup>
      <CatalogGroup title="RollLine">
        <Lines />
      </CatalogGroup>
    </>
  )
}
