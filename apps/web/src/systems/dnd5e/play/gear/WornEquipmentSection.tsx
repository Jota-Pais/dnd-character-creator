import { useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { ArmorCategory } from '@rpg/rules/systems/dnd5e/types/equipment'
import type { CarriedArmor } from '@rpg/rules/systems/dnd5e/types/session'
import { formatArmorClassBreakdown } from '@rpg/rules/systems/dnd5e/utils/armorClassUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { getArmorById } from '@rpg/rules/systems/dnd5e/utils/equipmentUtils'
import {
  ARMOR_TIME, describeArmorSetup, doffArmor, doffShield, donArmor, donShield, getWornArmor, resetWornArmor,
} from '@rpg/rules/systems/dnd5e/utils/playState'
import { describeUnproficientArmorRules } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { describeSpeedBonuses, formatSheetArmorSummary } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { Button } from '../../../../core/ui/actions/Button'
import { Badge } from '../../../../core/ui/content/Badge'
import { Callout } from '../../../../core/ui/content/Callout'
import { Note } from '../../../../core/ui/content/Note'
import { ChangeAnnouncer } from '../../../../core/ui/layers/ChangeAnnouncer'
import type { PlayTabProps } from '../usePlayView'

/** A seção do equipamento vestido, na aba Estado (o equipamento não ganhou aba própria). */
export const WORN_EQUIPMENT_SECTION_ID = 'play-worn-equipment'

const CATEGORY_LABEL: Record<ArmorCategory, string> = {
  light: 'Armadura leve',
  medium: 'Armadura média',
  heavy: 'Armadura pesada',
  shield: 'Escudo',
}

/** Uma armadura ou o escudo que o personagem carrega: o que é, se está vestido e o toque que troca. */
function ArmorRow({ armor, worn, view }: { armor: CarriedArmor; worn: boolean; view: PlayTabProps }) {
  const shield = armor.category === 'shield'
  const item = getArmorById(armor.id)
  const label = shield
    ? (worn ? 'Tirar o escudo' : 'Vestir o escudo')
    : `${worn ? 'Tirar' : 'Vestir'} ${armor.name}`
  const time = worn ? ARMOR_TIME[armor.category].doff : ARMOR_TIME[armor.category].don
  // O mesmo botão troca o rótulo, de "Vestir" para "Tirar" e de volta: o foco fica nele, e recusado também.
  function toggle() {
    view.run((st, sh) => (shield
      ? (worn ? doffShield(st, sh) : donShield(st, sh))
      : (worn ? doffArmor(st, sh) : donArmor(st, sh, armor.id))))
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0" data-testid={`worn-${armor.id}`}>
      <div className="grid min-w-0 gap-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body text-ink">
          <span className="font-semibold">{armor.name}</span>
          {worn && <Badge tone="success">vestid{shield ? 'o' : 'a'}</Badge>}
          {!armor.proficient && <Badge tone="warning">sem proficiência</Badge>}
        </p>
        <p className="text-small text-ink-muted">
          {CATEGORY_LABEL[armor.category]}
          {item ? ` · ${formatSheetArmorSummary(view.draft, item)}` : ''}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-meta text-ink-faint">{time}</span>
        <Button onClick={toggle}>{label}</Button>
      </div>
    </li>
  )
}

/**
 * Equipamento vestido (Fase 2, onda `armadura`): as armaduras e o escudo que o personagem carrega
 * (`sheet.carriedArmor`), cada um com o "Vestir" ou o "Tirar" (`donArmor`, `doffArmor`, `donShield`,
 * `doffShield`: um passo do desfazer cada, com o tempo da tabela no aviso), a CA de agora com a conta
 * e o que a armadura vestida muda — a proficiência, a Furtividade e o deslocamento, com os textos da
 * Revisão. Trocada no jogo, o "Voltar ao da ficha" (`resetWornArmor`) desfaz a troca. O draft nunca
 * muda: o criador e o PDF mostram a ficha.
 *
 * Foco (as regras do CLAUDE.md): o "Vestir" e o "Tirar" são o mesmo botão, que troca o rótulo, e o
 * foco fica nele; o "Voltar ao da ficha" some com o toque e leva o foco ao título da seção; recusado,
 * o aviso do pé diz por quê e o foco fica.
 */
export function WornEquipmentSection({ titleRef, ...view }: PlayTabProps & { titleRef: RefObject<HTMLHeadingElement | null> }) {
  const { draft, state, sheet, session, armorClass, baseArmorClass, run } = view
  const worn = getWornArmor(state, sheet)
  const bodies = sheet.carriedArmor.filter(a => a.category !== 'shield')
  const shield = sheet.carriedArmor.find(a => a.category === 'shield')
  const speedLines = describeSpeedBonuses(draft, getFinalAbilityScores(draft), session)
  const changed = state.wornArmor !== undefined
  // A região viva fala a troca: o vestido e a CA de então. A CA que só um efeito muda (o Escudo da
  // Fé, a Armadura Arcana) não é troca de armadura e fica com o fluxo do efeito, sem "Vestido:".
  const wornText = describeArmorSetup(worn)
  const [announced, setAnnounced] = useState({ worn: wornText, text: `Vestido: ${wornText}. CA ${armorClass.value}.` })
  if (announced.worn !== wornText) setAnnounced({ worn: wornText, text: `Vestido: ${wornText}. CA ${armorClass.value}.` })

  function reset() {
    const result = flushSync(() => run((st, sh) => resetWornArmor(st, sh)))
    if (result && !result.state.wornArmor) titleRef.current?.focus()
  }

  return (
    <div className="grid gap-3">
      {/* A CA nova sai no número, sem aviso: a troca é anunciada aqui. */}
      <ChangeAnnouncer text={announced.text} />
      <p className="text-body text-ink-muted" data-testid="worn-ac">
        <span className="font-semibold text-ink tabular-nums">CA {armorClass.value}</span>
        {armorClass.value !== baseArmorClass.value && ` (era ${baseArmorClass.value})`}
        {` = ${formatArmorClassBreakdown(armorClass)}`}
      </p>
      <ul className="divide-y divide-line">
        {bodies.map(a => <ArmorRow key={a.id} armor={a} worn={worn.bodyArmorId === a.id} view={view} />)}
        {shield && <ArmorRow key={shield.id} armor={shield} worn={worn.shield} view={view} />}
      </ul>
      {sheet.unproficientArmor.length > 0 && (
        <Callout title="Sem proficiência." text={describeUnproficientArmorRules(sheet.unproficientArmor)} />
      )}
      {armorClass.stealthDisadvantage && <Note>{armorClass.components[0]?.label}: desvantagem em Furtividade.</Note>}
      {speedLines.map(line => (
        <p key={line} className="text-small text-ink-muted">
          {line}
        </p>
      ))}
      {changed && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button onClick={reset}>Voltar ao da ficha</Button>
          <span className="text-small text-ink-muted">Na ficha: {describeArmorSetup(sheet.equippedArmor)}.</span>
        </div>
      )}
      <p className="text-meta text-ink-faint">O app não conta o tempo de vestir. Armadura nova entra pelo criador.</p>
    </div>
  )
}
