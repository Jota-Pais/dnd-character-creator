import { Sparkles, Trash2 } from 'lucide-react'
import { joinPt } from '@rpg/rules/core/utils/text'
import { Button } from '../../../../../core/ui/actions/Button'
import { IconButton } from '../../../../../core/ui/actions/IconButton'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Card } from '../../../../../core/ui/content/Card'
import { ElementLabel } from '../common/ElementLabel'
import type { PowerKey } from './equipmentPatches'
import type { UnitChoiceView } from './unitChoiceViews'
import { UnitChoices } from './UnitChoices'
import type { UnitView } from './units'

export interface UnitCardProps {
  unit: UnitView
  /** O item que falta (`firstPending`): o "Remover", o "Modificar" ou uma escolha desta unidade. */
  target: string | null
  onRemove: (unit: UnitView) => void
  onModify: (uid: string) => void
  onChoice: (choice: UnitChoiceView, value: string) => void
  onPower: (uid: string, power: PowerKey) => void
}

const mark = (on: boolean) => (on ? '' : undefined)

/**
 * Uma unidade da ficha: o nome, a categoria efetiva com o que a muda, os espaços, o que o item é, as
 * modificações e maldições aplicadas (com o preço), os avisos e, embaixo, as escolhas da unidade. O
 * "Modificar" abre a folha das modificações e maldições; o "Remover" tira a unidade.
 */
export function UnitCard({ unit, target, onRemove, onModify, onChoice, onPower }: UnitCardProps) {
  const head = [unit.kind, unit.category, unit.spaces].filter(Boolean).join(' · ')
  return (
    <Card as="li" className="grid gap-3">
      <div className="flex items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h4 className="font-sans text-body font-semibold text-ink">{unit.label}</h4>
          <p className="text-small text-ink-muted">{head}</p>
          {unit.breakdown && <p className="text-meta text-ink-faint">{unit.breakdown}</p>}
        </div>
        <IconButton label={`Remover ${unit.label}`} onClick={() => onRemove(unit)} data-pending-target={mark(target === `remove:${unit.uid}`)}>
          <Trash2 size={22} strokeWidth={1.75} />
        </IconButton>
      </div>
      {unit.facts.length > 0 && (
        <ul className="grid gap-0.5 text-small text-ink">
          {unit.facts.map(fact => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      )}
      {unit.description && <p className="text-small text-ink-muted">{unit.description}</p>}
      {unit.help && <Callout tone="help" title="Na sua ficha:" text={unit.help} />}
      {unit.mods.length > 0 && (
        <p className="text-small text-ink">
          <span className="font-semibold">Modificações:</span> {joinPt(unit.mods)}.
        </p>
      )}
      {unit.curses.length > 0 && (
        <div className="grid gap-1 text-small text-ink">
          <p className="font-semibold">Maldições</p>
          <ul className="grid gap-1">
            {unit.curses.map(curse => (
              <li key={curse.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>{curse.name}</span>
                {curse.element && <ElementLabel element={curse.element} />}
                {curse.detail && <span className="text-ink-muted">{curse.detail}</span>}
              </li>
            ))}
          </ul>
          {unit.price && <p className="text-meta text-ink-muted">Preço: {unit.price}.</p>}
        </div>
      )}
      {unit.warnings.length > 0 && (
        <ul className="grid gap-1">
          {unit.warnings.map(warning => (
            <li key={warning} className="text-small text-warning">
              {warning}
            </li>
          ))}
        </ul>
      )}
      {unit.modifiable && (
        <div>
          <Button
            icon={<Sparkles size={18} strokeWidth={1.75} />}
            aria-label={`Modificar ${unit.label}`}
            onClick={() => onModify(unit.uid)}
            data-pending-target={mark(target === `curses:${unit.uid}` || target === `modify:${unit.uid}`)}
          >
            Modificar
          </Button>
        </div>
      )}
      <UnitChoices
        label={unit.label}
        choices={unit.choices}
        powers={unit.powers}
        target={target}
        onChoice={onChoice}
        onPower={power => onPower(unit.uid, power)}
      />
    </Card>
  )
}
