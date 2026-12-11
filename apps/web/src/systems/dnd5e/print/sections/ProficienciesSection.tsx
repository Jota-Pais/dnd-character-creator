import { PrintAlert, PrintEntry, PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { getToolName } from '@rpg/rules/systems/dnd5e/utils/backgroundUtils'
import {
  getAllGrantedTools, getLanguageLabels, EXOTIC_LANGUAGE_NOTE, getExpertiseTools, getArmorProficiencyLabels,
  getWeaponProficiencyLabels, getUnproficientArmor, getUnproficientTools, formatUnproficientTool,
} from '@rpg/rules/systems/dnd5e/utils/proficiencyUtils'
import type { PrintSheet } from '../printSheet'

/**
 * As proficiências e os idiomas. O idioma exótico escolhido sai com "*" e a nota da p. 125, o mesmo
 * texto da Revisão. A ficha vai para a mesa: o custo de usar armadura sem proficiência (p. 144) vai
 * junto, e a ferramenta carregada sem proficiência (p. 156; p. 53 para o foco do bardo) também.
 */
export function ProficienciesSection({ sheet }: { sheet: PrintSheet }) {
  const { draft } = sheet
  const armor = getArmorProficiencyLabels(draft)
  const weapons = getWeaponProficiencyLabels(draft)
  const tools = getAllGrantedTools(draft)
  const expertiseTools = getExpertiseTools(draft)
  const { labels: languages, hasExoticNote } = getLanguageLabels(draft)
  const unproficientArmor = getUnproficientArmor(draft)
  return (
    <PrintSection title="Proficiências & Idiomas">
      {armor.length > 0 && <PrintEntry term="Armaduras:">{armor.join(', ')}</PrintEntry>}
      {weapons.length > 0 && <PrintEntry term="Armas:">{weapons.join(', ')}</PrintEntry>}
      {tools.length > 0 && (
        <PrintEntry term="Ferramentas:">
          {tools.map(tool => `${getToolName(tool)}${expertiseTools.includes(tool) ? ' (bônus dobrado)' : ''}`).join(', ')}
        </PrintEntry>
      )}
      <PrintEntry term="Idiomas:">{languages.join(', ') || '—'}</PrintEntry>
      {hasExoticNote && <PrintNote>{EXOTIC_LANGUAGE_NOTE}</PrintNote>}
      {unproficientArmor.length > 0 && (
        <PrintAlert>
          <strong className="font-semibold">Sem proficiência: {unproficientArmor.map(item => item.name).join(', ')}.</strong>{' '}
          Desvantagem em testes, resistências e ataques de Força ou Destreza; não conjura magias.
        </PrintAlert>
      )}
      {getUnproficientTools(draft).map(item => (
        <p key={item.itemId} className="mt-0.5">{formatUnproficientTool(item)}</p>
      ))}
    </PrintSection>
  )
}
