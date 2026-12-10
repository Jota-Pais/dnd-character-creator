import { Fragment } from 'react'
import { PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTrack } from '../../../../core/ui/print/PrintNumbers'
import { ABILITY_LABELS } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import {
  getSpell, getCombinedSpellSlots, getPactSlots, getSpellChoiceOverflows, getSecretSpellGroups,
  formatSecretGroupSpellName, getCasterColumnHeadings, getRepeatedSpells, formatRepeatedSpell,
  type CasterEntry, type FeatSpellBlock,
} from '@rpg/rules/systems/dnd5e/utils/spellUtils'
import type { Spell } from '@rpg/rules/systems/dnd5e/types/spell'
import { LabeledLine, SheetAlert, SheetSubheading } from '../sheetParts'
import { describeSpellRefresh, groupSpellNamesByLevel } from '../printText'
import type { PrintSheet } from '../printSheet'

/**
 * As magias: os espaços do pool combinado e os de Pacto, em bolinhas para marcar os gastos, e as
 * listas de cada classe que conjura e de cada talento que ensina magias (o Iniciado em Magia tem
 * seção mesmo sem classe conjuradora). A mesma magia em duas fontes a regra deixa, e a ficha só
 * avisa, como na Revisão.
 */
export function SpellsSection({ sheet }: { sheet: PrintSheet }) {
  const { draft, casters, known } = sheet
  if (casters.length === 0 && known.feats.length === 0) return null
  const slots = getCombinedSpellSlots(draft).map((count, i) => ({ level: i + 1, count })).filter(slot => slot.count > 0)
  const pact = getPactSlots(draft)
  return (
    <PrintSection title="Magias">
      {slots.length > 0 && (
        <LabeledLine label="Espaços (marque os gastos, recuperam em descanso longo)">
          {slots.map((slot, i) => (
            <Fragment key={slot.level}>
              {i > 0 && ' · '}
              {slot.level}º: <PrintTrack count={slot.count} label={`Espaços de ${slot.level}º nível`} />
            </Fragment>
          ))}
        </LabeledLine>
      )}
      {pact && (
        <LabeledLine label="Magia de Pacto">
          {pact.slotLevel}º: <PrintTrack count={pact.slots} label={`Espaços de Pacto de ${pact.slotLevel}º nível`} />
          {' '}(recupera em descanso curto)
        </LabeledLine>
      )}
      {getRepeatedSpells(draft).map(repeated => (
        <SheetAlert key={repeated.spellId}>
          <strong className="font-semibold">{formatRepeatedSpell(repeated)}</strong>
        </SheetAlert>
      ))}
      {casters.map(caster => (
        <CasterSpells key={caster.cls.id} sheet={sheet} caster={caster} />
      ))}
      {known.feats.map(block => (
        <FeatSpells key={block.featId} block={block} />
      ))}
    </PrintSection>
  )
}

/**
 * As magias de uma classe: quantas ela tem a cada descanso (o número que se refaz na mesa), o que
 * passa do que a classe deixa, os truques e as magias por nível, com os títulos das colunas da Revisão
 * (os Segredos que ocupam vaga já estão dentro), e os Segredos Mágicos, que contam como magias dela
 * (p. 54-55): os que ocupam vaga e os Adicionais, separados.
 */
function CasterSpells({ sheet, caster }: { sheet: PrintSheet; caster: CasterEntry }) {
  const { finalScores, isMulticlass } = sheet
  const { entry, casting } = caster
  const cantrips = caster.cantrips.map(id => getSpell(id)?.name).filter(Boolean)
  const spells = caster.spells.map(id => getSpell(id)).filter((spell): spell is Spell => spell !== undefined)
  const secretGroups = getSecretSpellGroups(caster)
  if (cantrips.length === 0 && spells.length === 0 && secretGroups.length === 0) return null
  const headings = getCasterColumnHeadings(caster, finalScores)
  const refresh = describeSpellRefresh(casting.spellcasting, entry.level, finalScores)
  return (
    <div className="mt-1.5">
      {isMulticlass && <SheetSubheading>{casting.label}</SheetSubheading>}
      {isMulticlass ? <p>{refresh}</p> : <LabeledLine label={casting.label}>{refresh}</LabeledLine>}
      {getSpellChoiceOverflows(caster, finalScores).map(overflow => (
        <SheetAlert key={overflow.text}>
          <strong className="font-semibold">{overflow.text}</strong>
        </SheetAlert>
      ))}
      {headings.hasCantrips && (
        <LabeledLine label={`${headings.cantrips}, sempre disponíveis`}>{cantrips.join(', ') || '—'}</LabeledLine>
      )}
      {headings.hasSpells && <p className="text-print-muted">{headings.spells}:</p>}
      {groupSpellNamesByLevel(spells).map(({ level, names }) => (
        <LabeledLine key={level} label={`${level}º nível`}>{names.join(', ')}</LabeledLine>
      ))}
      {secretGroups.map(group => (
        <LabeledLine key={group.title} label={group.title}>
          {group.spells.map(spell => formatSecretGroupSpellName(group, spell)).join(', ')}
        </LabeledLine>
      ))}
    </div>
  )
}

/**
 * As magias de um talento (o Iniciado em Magia, p. 170): a CD e o ataque pelo atributo da classe
 * escolhida, como na Revisão. O uso da magia de 1º nível se marca uma vez só, em Recursos, onde o
 * recurso leva o nome dela.
 */
function FeatSpells({ block }: { block: FeatSpellBlock }) {
  return (
    <div className="mt-1.5">
      <SheetSubheading>{block.label}</SheetSubheading>
      <p>
        CD: <strong className="font-semibold">{block.saveDc}</strong>
        {' · '}Ataque: <strong className="font-semibold">{block.attackBonus}</strong>
        {' · '}Atributo: {ABILITY_LABELS[block.ability].short}
      </p>
      {block.cantrips.length > 0 && (
        <LabeledLine label="Truques, sempre disponíveis">{block.cantrips.map(spell => spell.name).join(', ')}</LabeledLine>
      )}
      {block.spells.length > 0 && (
        <LabeledLine label={block.spellsTitle}>{block.spells.map(spell => spell.name).join(', ')}</LabeledLine>
      )}
    </div>
  )
}
