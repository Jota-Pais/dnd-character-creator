import { PrintGrid, PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintRow, type PrintMark } from '../../../../core/ui/print/PrintLists'
import { SKILLS } from '@rpg/rules/systems/dnd5e/utils/raceUtils'
import { ALL_ABILITY_SCORES, ABILITY_LABELS, formatModifier } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import {
  getSkillChecks, getSavingThrowChecks, describeHalfProficiencyOnChecks,
} from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import { describeConditionalSaveBonuses, type CheckProficiency } from '@rpg/rules/systems/dnd5e/utils/sheetEffects'
import type { PrintSheet } from '../printSheet'

/** A marca de cada linha e o que ela quer dizer, que a legenda embaixo das perícias repete. */
const MARKS: Record<CheckProficiency, { mark: PrintMark; label: string }> = {
  none: { mark: 'empty', label: 'sem proficiência' },
  proficient: { mark: 'filled', label: 'proficiente' },
  expertise: { mark: 'double', label: 'bônus de proficiência dobrado' },
}

/**
 * Os testes de resistência e as perícias, lado a lado: a marca da proficiência, o nome e o número, já
 * com a Especialização e a meia proficiência. O que vale só numa situação (a Aura de Proteção) fica
 * fora do número, numa linha com a condição; a meia proficiência diz onde mais vale (o teste de
 * atributo puro e o de ferramenta, que a ficha não imprime).
 */
export function ChecksSection({ sheet }: { sheet: PrintSheet }) {
  const { draft, finalScores } = sheet
  const saves = getSavingThrowChecks(draft, finalScores)
  const skills = getSkillChecks(draft, finalScores)
  return (
    <PrintGrid cols={2}>
      <PrintSection title="Testes de Resistência">
        {ALL_ABILITY_SCORES.map(ability => {
          const { mark, label } = MARKS[saves[ability].proficient ? 'proficient' : 'none']
          return (
            <PrintRow key={ability} mark={mark} markLabel={label} label={ABILITY_LABELS[ability].long} value={formatModifier(saves[ability].bonus)} />
          )
        })}
        {describeConditionalSaveBonuses(draft, finalScores).map(line => (
          <PrintNote key={line} className="mt-1">{line}</PrintNote>
        ))}
      </PrintSection>
      <PrintSection title="Perícias">
        {SKILLS.map(skill => {
          const check = skills[skill.id]
          const { mark, label } = MARKS[check.proficiency]
          return (
            <PrintRow
              key={skill.id}
              mark={mark}
              markLabel={label}
              label={`${skill.name} (${ABILITY_LABELS[check.ability].short})`}
              value={formatModifier(check.bonus)}
            />
          )
        })}
        <PrintNote className="mt-1">● proficiente · ◉ bônus de proficiência dobrado</PrintNote>
        {describeHalfProficiencyOnChecks(draft).map(line => (
          <PrintNote key={line.source}>
            {line.source}: {line.text}
          </PrintNote>
        ))}
      </PrintSection>
    </PrintGrid>
  )
}
