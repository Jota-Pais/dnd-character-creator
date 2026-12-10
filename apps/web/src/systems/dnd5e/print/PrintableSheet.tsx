import { PrintHeader, PrintLayout } from '../../../core/ui/print/PrintLayout'
import { formatModifier, getProficiencyBonus } from '@rpg/rules/systems/dnd5e/utils/abilityScoreUtils'
import { useCharacterStore } from '../stores/characterStore'
import { buildPrintSheet, describeIdentity } from './printSheet'
import { AbilitiesGrid } from './sections/AbilitiesGrid'
import { CombatBlock } from './sections/CombatBlock'
import { SessionSection } from './sections/SessionSection'
import { ChecksSection } from './sections/ChecksSection'
import { AttacksSection } from './sections/AttacksSection'
import { SpellsSection } from './sections/SpellsSection'
import { ResourcesSection } from './sections/ResourcesSection'
import { ProficienciesSection } from './sections/ProficienciesSection'
import { RaceSpellsSection } from './sections/RaceSpellsSection'
import { RaceTraitsSection } from './sections/RaceTraitsSection'
import { BackgroundSection } from './sections/BackgroundSection'
import { RoleplaySection } from './sections/RoleplaySection'
import { FightingStylesSection } from './sections/FightingStylesSection'
import { ProgressionSection } from './sections/ProgressionSection'
import { ClassFeaturesSection } from './sections/ClassFeaturesSection'
import { FeatsSection } from './sections/FeatsSection'
import { EquipmentSection } from './sections/EquipmentSection'
import { SpellDescriptionsSection } from './sections/SpellDescriptionsSection'

/**
 * A ficha impressa do D&D 5e (DESIGN.md, Casca e impressão): a página A4 do Grimório, com tudo o que
 * o jogador usa na mesa, na ordem da ficha. Os números vêm das funções do motor, as mesmas da
 * Revisão e do jogo; cada seção mora em `sections/`, e a que não tem o que mostrar não aparece.
 */
export function PrintableSheet() {
  const draft = useCharacterStore(state => state.draft)
  const sheet = buildPrintSheet(draft)
  return (
    <PrintLayout
      header={
        <PrintHeader
          name={draft.name.trim() || 'Personagem sem nome'}
          lines={[describeIdentity(draft), `Bônus de Proficiência ${formatModifier(getProficiencyBonus(sheet.level))}`]}
          emblem="d20"
          system="D&D 5e"
        />
      }
    >
      <AbilitiesGrid sheet={sheet} />
      <CombatBlock sheet={sheet} />
      <SessionSection sheet={sheet} />
      <ChecksSection sheet={sheet} />
      <AttacksSection sheet={sheet} />
      <SpellsSection sheet={sheet} />
      <ResourcesSection sheet={sheet} />
      <ProficienciesSection sheet={sheet} />
      <RaceSpellsSection sheet={sheet} />
      <RaceTraitsSection sheet={sheet} />
      <BackgroundSection sheet={sheet} />
      <RoleplaySection sheet={sheet} />
      <FightingStylesSection sheet={sheet} />
      <ProgressionSection sheet={sheet} />
      <ClassFeaturesSection sheet={sheet} />
      <FeatsSection sheet={sheet} />
      <EquipmentSection sheet={sheet} />
      <SpellDescriptionsSection sheet={sheet} />
    </PrintLayout>
  )
}
