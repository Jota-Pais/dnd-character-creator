import { useState } from 'react'
import { Chip } from '../actions/Chip'
import { FavoriteToggle } from '../actions/FavoriteToggle'
import { SlotToggle } from '../actions/SlotToggle'
import { LiveRegion } from '../layers/LiveRegion'
import { CatalogGroup } from './CatalogGroup'

/** Os chips do topo do jogo, em cada tom, o que liga e desliga e o que leva uma ação ao lado. */
function Chips() {
  const [inspired, setInspired] = useState(true)
  const [concentrating, setConcentrating] = useState(true)
  const [touched, setTouched] = useState('')
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5 rounded-card border border-line bg-surface p-3">
        <Chip pressed={inspired} onClick={() => setInspired(on => !on)}>
          Inspiração
        </Chip>
        {concentrating && (
          <Chip
            tone="info"
            onClick={() => setTouched('Aqui abriria a concentração, na aba Estado.')}
            label="Concentrado em Bênção: ver a concentração"
            action={{ label: 'encerrar', ariaLabel: 'Encerrar a concentração em Bênção', onClick: () => setConcentrating(false) }}
          >
            Concentrado: Bênção
          </Chip>
        )}
        <Chip tone="accent" onClick={() => setTouched('Aqui abriria os efeitos ativos.')} label="Fúria: ver os efeitos ativos">
          Fúria
        </Chip>
        <Chip tone="warning">Caído</Chip>
        <Chip tone="muted">Enfeitiçado (suspensa)</Chip>
        <Chip onClick={() => setTouched('Aqui abriria o descanso.')}>Descanso · Dados de Vida 3/5</Chip>
      </div>
      <LiveRegion>{touched}</LiveRegion>
    </div>
  )
}

/** A estrela dos favoritos, desmarcada e marcada. */
function Stars() {
  const [stealth, setStealth] = useState(false)
  const [sword, setSword] = useState(true)
  return (
    <div className="flex items-center gap-1 rounded-card border border-line bg-surface p-3">
      <FavoriteToggle name="Furtividade" pressed={stealth} onPressedChange={setStealth} />
      <FavoriteToggle name="Espada longa" pressed={sword} onPressedChange={setSword} />
    </div>
  )
}

/** As quatro casas do turno, que se riscam ao usar: a do movimento com o que resta. */
function TurnSlots() {
  const [used, setUsed] = useState<Record<string, boolean>>({ action: true })
  const slots = [
    { id: 'action', label: 'Ação', name: 'Ação' },
    { id: 'bonus', label: 'Bônus', name: 'Ação bônus' },
    { id: 'movement', label: 'Movimento', name: 'Movimento', value: '9 m' },
    { id: 'reaction', label: 'Reação', name: 'Reação' },
  ]
  return (
    <div role="group" aria-label="Neste turno" className="grid max-w-sm grid-cols-[1fr_1fr_1.35fr_1fr] gap-1.5">
      {slots.map(({ id, label, name, value }) => (
        <SlotToggle
          key={id}
          label={label}
          value={value}
          pressed={used[id] ?? false}
          onPressedChange={pressed => setUsed(u => ({ ...u, [id]: pressed }))}
          aria-label={`${name}: ${value ?? (used[id] ? 'usada' : 'livre')}`}
        />
      ))}
    </div>
  )
}

/** O que só o jogo usa entre as ações (DESIGN.md, Ações e Jogo): o chip, a estrela e a casa do turno. */
export function ActionsChips() {
  return (
    <>
      <CatalogGroup title="Chip">
        <Chips />
      </CatalogGroup>
      <CatalogGroup title="FavoriteToggle">
        <Stars />
      </CatalogGroup>
      <CatalogGroup title="SlotToggle">
        <TurnSlots />
      </CatalogGroup>
    </>
  )
}
