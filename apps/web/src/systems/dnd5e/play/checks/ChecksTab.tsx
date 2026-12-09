import { useMemo } from 'react'
import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { ABILITY_LABELS, ALL_ABILITY_SCORES, formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { getFinalAbilityScores } from '@rpg/rules/systems/dnd5e/utils/asiUtils'
import { SKILLS } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import { getPlayEffects } from '@rpg/rules/systems/dnd5e/utils/playState'
import { getSkillChecks, type SkillCheck } from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import type { PassiveGuide } from '@rpg/rules/systems/dnd5e/utils/rollGuide'
import {
  getBestHalfProficiencySource, getHalfProficiencySources, type HalfProficiencySource,
} from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import { cx } from '../../../../core/ui/cx'
import { Callout } from '../../../../core/ui/content/Callout'
import { Card } from '../../../../core/ui/content/Card'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { Section } from '../../../../core/ui/content/Section'
import { Stat } from '../../../../core/ui/content/Stat'
import { StatGrid } from '../../../../core/ui/content/StatGrid'
import { RollMarks } from '../lines/RollMarks'
import { rollButtonLabel } from '../playFormat'
import { passiveSource, spellSaveDcSource } from '../recipe/numberSources'
import type { PlayTabProps } from '../usePlayView'
import { CheckLine } from './CheckLine'

/**
 * O selo da perícia: a especialização e a proficiência, da ficha; sem elas, a meia proficiência
 * (Versatilidade, Atletismo Extraordinário), quando uma fonte vale no atributo da perícia — a mesma
 * conta que já está no número.
 */
function skillBadge(check: SkillCheck, halfSources: HalfProficiencySource[]): string | null {
  if (check.proficiency === 'expertise') return 'especialização'
  if (check.proficiency === 'proficient') return 'proficiente'
  return getBestHalfProficiencySource(halfSources, check.ability) ? 'meia proficiência' : null
}

/** "Desvantagem: Envenenado (−5)": o que mudou a Percepção passiva da ficha agora (pág. 175 e 177). */
function describePassiveAdjustment(passive: PassiveGuide): string | null {
  if (passive.adjustment === 0) return null
  const [mode, reasons, sign] = passive.adjustment > 0
    ? ['Vantagem', passive.advantage, '+5']
    : ['Desvantagem', passive.disadvantage, '−5']
  return `${mode}: ${reasons.map(r => r.label).join(', ')} (${sign})`
}

/** A linha de um atributo na grade: o teste de atributo, que o toque abre. */
function abilityStat(ab: AbilityScore, { guide, sheet, openRecipe }: Pick<PlayTabProps, 'guide' | 'sheet' | 'openRecipe'>) {
  const entry = guide.checks[ab]
  return (
    <Stat
      key={ab}
      label={`${ABILITY_LABELS[ab].long} ${sheet.abilityScores[ab]}`}
      value={<>{formatModifier(entry.modifier)} <RollMarks entry={entry} /></>}
      onOpen={() => openRecipe(entry)}
      openLabel={rollButtonLabel(entry)}
    />
  )
}

/**
 * Aba "Testes" (DESIGN.md, Jogo; o `tTestes` do protótipo): os seis atributos numa grade (o toque
 * abre o teste de atributo), os testes de resistência e as 18 perícias em linhas, cada número já com o
 * modo das condições e da ficha resolvido, e o que não se rola (a Percepção passiva e a CD de magia),
 * que abre o "de onde vem". As linhas condicionais das condições ativas ficam num bloco "Lembretes"
 * no topo: elas nunca mudam o número.
 *
 * Do md para cima, os atributos ficam numa linha e as listas em duas colunas: os testes de
 * resistência e o que não se rola numa, as perícias na outra, lidas de cima para baixo.
 */
export function ChecksTab({ draft, state, sheet, guide, openRecipe, openSource }: PlayTabProps) {
  const lines = getPlayEffects(state, sheet).lines
  // Proficiência e Especialização de cada perícia: a mesma fonte da Revisão e do PDF.
  const skillChecks = useMemo(() => getSkillChecks(draft, getFinalAbilityScores(draft)), [draft])
  const halfSources = useMemo(() => getHalfProficiencySources(draft), [draft])
  const passive = guide.passivePerception

  return (
    <div
      className={cx(
        'grid gap-4.5 md:grid-cols-2 md:items-start',
        // A última linha é flexível: a coluna das perícias, mais alta, não abre espaço entre os blocos
        // da outra coluna.
        lines.length > 0 ? 'md:grid-rows-[auto_auto_auto_1fr]' : 'md:grid-rows-[auto_auto_1fr]',
      )}
    >
      {lines.length > 0 && (
        <Section title="Lembretes" className="md:col-span-2">
          <Callout
            title="Valem só quando a situação acontece na mesa."
            text="O app não muda os números por elas."
            items={lines.map(l => `${l.source.label}: ${l.text}`)}
          />
        </Section>
      )}

      <Section title="Atributos" className="md:col-span-2">
        <StatGrid columns={3} className="md:grid-cols-6">
          {ALL_ABILITY_SCORES.map(ab => abilityStat(ab, { guide, sheet, openRecipe }))}
        </StatGrid>
      </Section>

      <Section title="Testes de resistência" className="md:col-start-1">
        <Card list>
          {ALL_ABILITY_SCORES.map(ab => (
            <CheckLine
              key={ab}
              entry={guide.saves[ab]}
              name={<><span className="sr-only">TR de</span> {ABILITY_LABELS[ab].long}</>}
              badge={sheet.savingThrows[ab].proficient ? 'proficiente' : null}
              onOpen={openRecipe}
            />
          ))}
        </Card>
      </Section>

      <Section title="Perícias" className="md:col-start-2 md:row-span-2">
        <Card list>
          {SKILLS.map(skill => {
            const entry = guide.skills[skill.id]
            const check = skillChecks[skill.id]
            if (!entry || !check) return null
            return (
              <CheckLine
                key={skill.id}
                entry={entry}
                name={<>{entry.label} <span aria-hidden="true" className="text-meta text-ink-faint">{ABILITY_LABELS[check.ability].short}</span></>}
                badge={skillBadge(check, halfSources)}
                onOpen={openRecipe}
              />
            )
          })}
        </Card>
      </Section>

      <Section title="O que não se rola" className="md:col-start-1">
        <Card list>
          <RollLine
            name={passive.label}
            formula={passive.value}
            sub={describePassiveAdjustment(passive)}
            onOpen={() => openSource(passiveSource(passive))}
          />
          {guide.spellcasting.map(sc => (
            <RollLine
              key={sc.key}
              name={<>CD de magia <span className="text-meta text-ink-faint">{sc.label}</span></>}
              formula={sc.saveDc}
              onOpen={() => openSource(spellSaveDcSource(sc))}
            />
          ))}
        </Card>
      </Section>
    </div>
  )
}
