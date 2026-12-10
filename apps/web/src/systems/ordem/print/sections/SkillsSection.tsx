import type { ReactNode } from 'react'
import { Wrench } from 'lucide-react'
import type { OrdemCharacterDraft } from '@rpg/rules/systems/ordem/types/character'
import type { Skill } from '@rpg/rules/systems/ordem/types/skill'
import { ATTRIBUTE_ABBREV } from '@rpg/rules/systems/ordem/utils/attributeUtils'
import { GRADE_BONUS, getSkillGrade, getTrainedSkills } from '@rpg/rules/systems/ordem/utils/characterUtils'
import { getKitSkills, hasKitForSkill } from '@rpg/rules/systems/ordem/utils/equipmentUtils'
import { getConditionalSkillBonuses, getSkillBonusTotal, getSkillDicePool } from '@rpg/rules/systems/ordem/utils/sheetEffects'
import { SKILLS, getSkillKitName, getSkillName } from '@rpg/rules/systems/ordem/utils/skillUtils'
import { PrintNote, PrintSection } from '../../../../core/ui/print/PrintBlocks'
import { PrintTable, type PrintColumn } from '../../../../core/ui/print/PrintLists'
import { formatBonus } from '../printRows'

const COLUMNS: readonly PrintColumn[] = [
  { label: 'Perícia' },
  { label: 'Dados (d20)', align: 'center' },
  { label: 'Treino', align: 'center' },
  { label: 'Outros', align: 'center' },
]

/**
 * A perícia que exige kit: a chave inglesa, no lugar do martelo e picareta de antes, que é emoji. Na
 * linha, ela tem nome para o leitor de tela da prévia; na legenda, o texto ao lado já diz.
 */
function KitMark({ label }: { label?: string }) {
  return label ? (
    <Wrench size={10} strokeWidth={2.25} role="img" aria-label={label} className="ml-px inline-block" />
  ) : (
    <Wrench size={10} strokeWidth={2.25} className="inline-block" />
  )
}

/**
 * O trecho miúdo dentro da linha da tabela (a sigla do atributo, o grau). Sem entrelinha própria: com a
 * do `text-sheet-small`, ele passa da linha do texto e cada linha da tabela cresce 1 px.
 */
const SMALL = 'text-sheet-small leading-none text-print-muted'

/**
 * A linha para o lápis na coluna Outros. É a do `PrintBlank`, sem a altura dele: com 1,1em e
 * alinhado pela base, ele passa da linha do texto e deixa cada uma das 28 linhas da tabela mais alta.
 */
function CellBlank() {
  return <span className="inline-block w-12 border-b border-print-faint" />
}

/**
 * A linha de uma perícia: o nome com as marcas (* só treinada, + penalidade de carga, o kit e o ✓ de
 * quem o tem) e o grau acima de treinado, os dados do atributo, o bônus do treino e o que soma fora
 * dele, ou a linha para o lápis. A treinada vem em negrito; a destreinada, na tinta mais clara.
 */
function skillRow(draft: OrdemCharacterDraft, skill: Skill, trained: boolean): ReactNode[] {
  const grade = getSkillGrade(draft, skill.id)
  const pool = getSkillDicePool(draft, skill.id)
  const training = GRADE_BONUS[grade]
  // Os bônus que valem sempre (Sensitivo, Gatuno, os acessórios). Os condicionais vão embaixo da tabela.
  const other = getSkillBonusTotal(draft, skill.id)
  const cells: ReactNode[] = [
    <>
      {skill.name}
      {skill.trainedOnly && '*'}
      {skill.loadPenalty && '+'}
      {skill.kit && <KitMark label="exige kit" />}
      {skill.kit && hasKitForSkill(draft, skill.id) && (
        <span role="img" aria-label="você tem o kit">
          ✓
        </span>
      )}
      {grade !== 'destreinado' && grade !== 'treinado' && <span className={`${SMALL} font-normal`}> ({grade})</span>}
    </>,
    <>
      {pool.mode === 'worst' ? `${pool.dice} pior` : pool.dice} <span className={SMALL}>{ATTRIBUTE_ABBREV[skill.attribute]}</span>
    </>,
    training > 0 ? formatBonus(training) : '0',
    other > 0 ? formatBonus(other) : <CellBlank />,
  ]
  return cells.map(cell => <span className={trained ? 'font-semibold' : 'text-print-muted'}>{cell}</span>)
}

/**
 * As 28 perícias numa tabela, como na Ficha de Agente: a coluna Outros fica para o lápis quando nada
 * soma. Embaixo, a legenda das marcas, os kits que o agente carrega e os bônus que só valem numa
 * situação. A ficha informa o kit, mas não aplica o −5 de quem está sem ele: quem decide é o mestre.
 *
 * A tabela vem numa entrelinha mais justa (`leading-tight`, que o `text-sheet-body` da tabela lê):
 * são 28 linhas, e com a entrelinha do texto corrido a página 1 de um agente com muitos ataques e
 * explosivos passava da folha.
 */
export function SkillsSection({ draft }: { draft: OrdemCharacterDraft }) {
  const trained = getTrainedSkills(draft)
  const kits = getKitSkills(draft)
  const conditional = getConditionalSkillBonuses(draft)
  return (
    <PrintSection title="Perícias">
      <PrintTable
        className="leading-tight"
        columns={COLUMNS}
        rows={SKILLS.map(skill => skillRow(draft, skill, trained.includes(skill.id)))}
      />
      <PrintNote className="mt-1">
        + Penalidade de carga. * Somente treinada. <KitMark /> Exige kit (✓ você tem). Role os d20 indicados e use o melhor + bônus.
      </PrintNote>
      {kits.length > 0 && (
        <PrintNote className="mt-1">
          <strong className="font-semibold">Kits:</strong> {kits.map(k => `${getSkillKitName(k.skillId)} (${k.source})`).join(' · ')}.
        </PrintNote>
      )}
      {conditional.length > 0 && (
        <div className="mt-1">
          <PrintNote className="font-semibold">Bônus condicionais (não somados na coluna Outros):</PrintNote>
          {conditional.map((b, i) => (
            <PrintNote key={i}>
              {b.skillIds.map(id => getSkillName(id)).join(' e ')} +{b.value} — {b.source}, {b.condition}.
            </PrintNote>
          ))}
        </div>
      )}
    </PrintSection>
  )
}
