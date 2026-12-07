import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { formatBagQuantity, getItemUseGuide, isBagAdjustable, type BagEntry } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import {
  adjustItem, recoverAmmo, spendAmmo,
  // "use…" no nome engana a regra dos hooks: é a operação pura da bolsa.
  useItem as applyItemUse,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { Button } from '../../../../core/ui/actions/Button'
import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { NumberField } from '../../../../core/ui/fields/NumberField'
import { refused } from './bagText'
import type { PlayTabProps } from '../usePlayView'

/**
 * O "Usar" de um item, aberto embaixo dele: o texto do livro, as jogadas (a cura da poção, o dano do
 * ácido), que abrem a receita, e o toque que gasta. A cura em você pede o número que a mesa rolou
 * (decisão da Fase 2, como no Dado de Vida); em outra criatura, a cura e o efeito são dela, e só a
 * peça sai da bolsa.
 */
function UseItemPanel({ item, view, onDone }: { item: BagEntry; view: PlayTabProps; onDone: (usedLast: boolean) => void }) {
  const guide = getItemUseGuide(item.id)
  const [heal, setHeal] = useState('')
  const outcomes = item.use?.outcomes ?? []
  const healing = outcomes.some(o => o.kind === 'heal')
  const onSelf = healing || outcomes.some(o => o.kind === 'toggleOn')
  const healValue = /^\d+$/.test(heal.trim()) ? Number(heal.trim()) : 0
  const rolls = guide ? [guide.heal, ...guide.damage].filter(entry => entry !== null) : []

  function use(self: boolean) {
    const result = view.run((st, sh) => applyItemUse(st, sh, item.id, {
      now: Date.now(),
      self,
      ...(self && healing ? { heal: healValue } : {}),
    }))
    if (!refused(result)) onDone(item.quantity === 1)
  }

  return (
    <div className="grid gap-3">
      {item.use && (
        <p className="text-small text-ink-muted">
          {item.use.summary} (pág. {item.use.page})
        </p>
      )}
      {rolls.length > 0 && (
        <Card list>
          {rolls.map(entry => <RollLine key={entry.id} name={entry.label} formula={entry.formula} onOpen={() => view.openRecipe(entry)} />)}
        </Card>
      )}
      {guide?.lines.map(line => <Note key={line}>{line}</Note>)}
      {healing && <NumberField label="Quanto curou" hint="O que a mesa rolou para a cura." value={heal} onValueChange={setHeal} className="max-w-48" />}
      <div className="flex flex-wrap gap-2">
        {onSelf ? (
          <>
            <Button disabled={healing && healValue <= 0} onClick={() => use(true)}>
              Usar em mim
            </Button>
            <Button onClick={() => use(false)}>Usar em outra criatura</Button>
          </>
        ) : (
          <Button onClick={() => use(false)}>Usar {item.name}</Button>
        )}
        <Button variant="ghost" onClick={() => onDone(false)}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}

/**
 * Um item da bolsa: o nome, quantos há e os toques dele (o −1 e o +1, o "Recuperar metade" da
 * munição, o Usar). Foco: o −1 e o +1 ficam; o "Recuperar metade" some com o toque e leva o foco ao
 * −1; o Usar que acaba com a última peça leva o foco ao +1 do item, e o "Cancelar", ao Usar. O −1 a 0
 * continua ativo: o motor recusa e diz por quê (apagado, o botão perderia o foco).
 */
export function BagItemRow({ item, view }: { item: BagEntry; view: PlayTabProps }) {
  const [open, setOpen] = useState(false)
  const useButton = useRef<HTMLButtonElement>(null)
  const minusRef = useRef<HTMLButtonElement>(null)
  const plusRef = useRef<HTMLButtonElement>(null)
  const ammo = item.category === 'ammunition'
  const adjustable = isBagAdjustable(view.sheet, item.id)
  const recoverable = Math.floor(item.spent / 2)

  function closeUse(usedLast: boolean) {
    flushSync(() => setOpen(false))
    // Gasta a última peça, o Usar some: o foco vai ao +1, que fica.
    ;(usedLast ? plusRef.current : useButton.current)?.focus()
  }
  function recover() {
    flushSync(() => view.run((st, sh) => recoverAmmo(st, sh, item.id)))
    minusRef.current?.focus()
  }

  return (
    <li className="grid gap-3 py-3 first:pt-0 last:pb-0" data-testid={`bag-${item.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p className="min-w-0 text-body text-ink">
          {item.name} <span className="text-ink-muted tabular-nums">{formatBagQuantity(item, item.quantity)}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {item.use && item.quantity > 0 && (
            <Button ref={useButton} aria-expanded={open} onClick={() => setOpen(o => !o)}>
              Usar
            </Button>
          )}
          {(adjustable || ammo) && (
            <Button
              ref={minusRef}
              aria-label={`Tirar 1 de ${item.name}`}
              onClick={() => view.run((st, sh) => (ammo ? spendAmmo(st, sh, item.id) : adjustItem(st, sh, item.id, -1)))}
            >
              −1
            </Button>
          )}
          {adjustable && (
            <Button ref={plusRef} aria-label={`Pôr 1 de ${item.name}`} onClick={() => view.run((st, sh) => adjustItem(st, sh, item.id, 1))}>
              +1
            </Button>
          )}
          {ammo && recoverable > 0 && <Button onClick={recover}>Recuperar metade ({recoverable})</Button>}
        </div>
      </div>
      {open && <UseItemPanel item={item} view={view} onDone={closeUse} />}
    </li>
  )
}
