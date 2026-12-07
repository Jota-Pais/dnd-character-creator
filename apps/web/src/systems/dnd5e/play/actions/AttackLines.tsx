import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { rollFavoriteId } from '@rpg/rules/systems/dnd5e/utils/favorites'
import { getWeaponAmmo } from '@rpg/rules/systems/dnd5e/utils/inventoryPlay'
import { recoverAmmo, spendAmmo } from '@rpg/rules/systems/dnd5e/utils/playState'
import type { AttackGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import { Button } from '../../../../core/ui/actions/Button'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { FavoriteStar } from '../lines/FavoriteStar'
import { describeRollReasons } from '../lines/rollReasons'
import type { PlayTabProps } from '../usePlayView'
import { RollNumber } from './RollNumber'

/**
 * As linhas de ataque da ficha, que a ação Atacar mostra na aba Ações e os Favoritos repetem: os
 * números da mesma fonte da Revisão e do PDF (`getSheetAttacks`, pelo guia de rolagens).
 */

export type AttackLineView = Pick<PlayTabProps, 'guide' | 'openRecipe' | 'state' | 'sheet' | 'run'>

/**
 * A munição da arma (onda `inventario`): "Flechas: 18", o −1 do tiro (`spendAmmo`: conta como ataque
 * seu no turno) e o "Recuperar metade (N)" do fim da batalha (pág. 149). Na mesa, gastar uma flecha é
 * um toque. Sem munição, o −1 continua ativo e o motor recusa dizendo por quê (um botão apagado
 * perderia o foco). O "Recuperar" some com o toque e leva o foco ao −1.
 */
function AmmoRow({ weaponId, view }: { weaponId: string; view: AttackLineView }) {
  const minusRef = useRef<HTMLButtonElement>(null)
  const { state, sheet, run } = view
  const ammo = getWeaponAmmo(state, sheet, weaponId)
  if (!ammo) return null
  const { ammoId, name, quantity, recoverable } = ammo
  function recover() {
    flushSync(() => run((st, sh) => recoverAmmo(st, sh, ammoId)))
    minusRef.current?.focus()
  }
  return (
    <div className="flex flex-wrap items-center gap-2 pb-2.5" data-testid={`ammo-${weaponId}`}>
      <span className="font-sans text-small text-ink-muted tabular-nums lining-nums">
        {name}: {quantity}
      </span>
      <Button ref={minusRef} onClick={() => run((st, sh) => spendAmmo(st, sh, ammoId, weaponId))} aria-label={`Gastar 1 de ${name}`}>
        −1
      </Button>
      {recoverable > 0 && <Button onClick={recover}>Recuperar metade ({recoverable})</Button>}
    </div>
  )
}

/**
 * Uma arma, numa linha (`RollLine`): o nome, o bônus de ataque com as marcas do modo e o dano. Tocar
 * abre a receita do ataque, que leva ao dano e ao dano a duas mãos. A sublinha diz quem mudou o modo
 * ("Desvantagem: Caído"), o "2 ataques por ação" do Ataque Extra e as propriedades. Embaixo, a
 * munição e as notas da arma (Duelismo, Armas Grandes, Dano de Fúria…).
 */
export function AttackLine({ attack, view }: { attack: AttackGuide; view: AttackLineView }) {
  const { damage } = attack
  const sub = [
    describeRollReasons(attack.attack),
    attack.attacksPerAction > 1 ? `${attack.attacksPerAction} ataques por ação` : null,
    attack.properties || null,
  ].filter(Boolean).join(' · ')
  return (
    <div className="border-b border-line last:border-b-0" data-testid={`attack-${attack.key}`}>
      {/* A linha sozinha no seu bloco: o filete dela some, e o do bloco separa a arma seguinte. */}
      <div>
        <RollLine
          strong
          name={attack.name}
          formula={<><RollNumber entry={attack.attack} /> · {damage ? damage.formula : 'sem dano'}</>}
          sub={sub || undefined}
          onOpen={() => view.openRecipe(attack.attack)}
          end={<FavoriteStar id={rollFavoriteId(attack.attack.id)} name={attack.name} />}
        />
      </div>
      <AmmoRow weaponId={attack.key} view={view} />
      {attack.notes.length > 0 && (
        <ul className="grid list-disc gap-0.5 pb-2.5 pl-4 font-sans text-meta text-ink-faint">
          {attack.notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * O rodapé do crítico, pela margem do guia: "20 natural" ou a do Campeão, que vale nas armas e no
 * golpe desarmado, os ataques com arma da aba.
 */
function critFooter(attacks: AttackGuide[]): string {
  const threshold = Math.min(...attacks.map(a => a.critThreshold))
  if (threshold >= 20) return '20 natural: crítico, os dados de dano dobram.'
  const range = threshold === 19 ? '19 ou 20' : `${threshold} a 20`
  return `${range} natural é crítico se acertar (só o 20 acerta sempre): os dados de dano dobram.`
}

/**
 * Uma linha por ataque da ficha, com o bônus já com o modo das condições, e o rodapé do crítico (20
 * natural, ou a margem do `critThreshold`): os dados de dano dobram (pág. 198), e a folha do ataque
 * leva ao dano normal ou ao do crítico.
 */
export function AttackLines({ view }: { view: AttackLineView }) {
  const { attacks } = view.guide
  if (attacks.length === 0) return <p className="py-2.5 font-sans text-small text-ink-muted">Nenhum ataque na ficha.</p>
  return (
    <>
      <div>
        {attacks.map(attack => (
          <AttackLine key={attack.key} attack={attack} view={view} />
        ))}
      </div>
      <p className="border-t border-line py-2.5 font-sans text-meta text-ink-faint">
        Toque no ataque para ver o que rolar; se acertar, a folha leva ao dano. {critFooter(attacks)}
      </p>
    </>
  )
}
