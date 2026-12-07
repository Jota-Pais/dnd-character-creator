import { Card } from '../../../../core/ui/content/Card'
import { Note } from '../../../../core/ui/content/Note'
import { RollLine } from '../../../../core/ui/content/RollLine'
import { Section } from '../../../../core/ui/content/Section'
import { FavoriteStar } from '../lines/FavoriteStar'
import type { RuleBlock, RuleEntry, RuleGroup, RuleSection } from './ruleTypes'

type OpenRule = (entry: RuleEntry) => void

/**
 * As linhas de um grupo num cartão: o nome, o valor curto ao lado (o tempo de conjuração, o nível, o
 * momento da ação) e a linha de baixo; o toque abre a folha da regra. A magia do grimório e a ação da
 * ficha têm a estrela dos Favoritos, que as fixa no topo da aba Ações. Do md para cima, o cartão se
 * divide em colunas lidas de cima para baixo, sem partir uma linha entre duas.
 */
function RuleLines({ entries, onOpen }: { entries: RuleEntry[]; onOpen: OpenRule }) {
  return (
    <Card list className="md:columns-2 md:gap-x-6 md:*:break-inside-avoid lg:columns-3">
      {entries.map(entry => (
        <RollLine
          key={entry.key}
          strong
          name={entry.name}
          formula={entry.meta}
          sub={entry.line}
          onOpen={() => onOpen(entry)}
          end={entry.favoriteId ? <FavoriteStar id={entry.favoriteId} name={entry.favoriteName ?? entry.name} /> : undefined}
        />
      ))}
    </Card>
  )
}

/** Um grupo, com o subtítulo ("Truques", "1º nível", "Dádiva do Pacto") quando tem. */
function RuleGroupView({ group, level, onOpen }: { group: RuleGroup; level: 3 | 4; onOpen: OpenRule }) {
  const lines = <RuleLines entries={group.entries} onOpen={onOpen} />
  return group.title ? <Section title={group.title} level={level}>{lines}</Section> : lines
}

/**
 * Um bloco: o da classe na multiclasse, o do talento ou o da raça, com o rótulo como título, e os
 * subtítulos dos grupos um nível abaixo dele. Sem rótulo, os grupos ficam direto na seção.
 */
function RuleBlockView({ block, onOpen }: { block: RuleBlock; onOpen: OpenRule }) {
  const groups = (
    <div className="grid gap-4">
      {block.groups.map((group, index) => (
        <RuleGroupView key={`${index}:${group.title ?? ''}`} group={group} level={block.label ? 4 : 3} onOpen={onOpen} />
      ))}
    </div>
  )
  return block.label ? <Section title={block.label} level={3}>{groups}</Section> : groups
}

/**
 * As seções da aba Regras, por tipo (as magias, as características de classe, os traços raciais, os
 * talentos, os itens, as ações em combate, as condições e o descanso), cada uma com o título e, nas
 * Magias, a restrição de conjuração que vale para todas (a da Fúria).
 */
export function RuleSectionList({ sections, onOpen }: { sections: readonly RuleSection[]; onOpen: OpenRule }) {
  return (
    <>
      {sections.map(section => (
        <Section key={section.id} title={section.title}>
          {section.notes?.map(note => <Note key={note}>{note}</Note>)}
          <div className="grid gap-6">
            {section.blocks.map((block, index) => (
              <RuleBlockView key={`${index}:${block.label ?? ''}`} block={block} onOpen={onOpen} />
            ))}
          </div>
        </Section>
      ))}
    </>
  )
}
