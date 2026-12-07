import { useMemo } from 'react'
import { getSpellGuide, spellGuideRolls } from '@rpg/rules/systems/dnd5e/utils/spellGuide'
import { GainList } from '../../../../core/ui/content/GainList'
import { Note } from '../../../../core/ui/content/Note'
import { Section } from '../../../../core/ui/content/Section'
import { RuleText } from '../../ui/RuleText'
import { SpellRecipe } from '../magic/SpellRecipe'
import type { PlayTabProps } from '../usePlayView'
import { describeSpellKind, describeSpellRows } from './ruleReference'
import type { RuleDetail, RuleEntry } from './ruleTypes'

/** O que a folha de uma regra lê da tela do jogo: a ficha e a sessão, para a receita da magia. */
export type RuleSheetContext = Pick<PlayTabProps, 'draft' | 'state' | 'guide' | 'openRecipe'>

/** O tipo no topo da folha ("Condição · pág. 292"), em maiúsculas pequenas, como no protótipo. */
const KICKER = 'text-eyebrow uppercase text-ink-faint'
const TEXT = 'text-body text-ink'
const TEXT_HEADING = 'mt-3 text-eyebrow uppercase text-ink-faint first:mt-0'

/**
 * A folha de uma magia: o tipo e a origem, o que se lê antes de conjurar, o que proíbe conjurá-la
 * numa situação (em fúria), o que rolar nela (o guia da magia revisada, `getSpellGuide`: o ataque e
 * o dano abrem a receita por cima da folha) e o texto inteiro. Sem conjurar: quem conjura é a aba Magia.
 */
function SpellRuleBody({ detail, context }: { detail: Extract<RuleDetail, { kind: 'spell' }>; context: RuleSheetContext }) {
  const { spell, source, notes, casterKey, castLevel } = detail
  const { draft, state, guide: rollGuide, openRecipe } = context
  // Sem `castLevel`, o guia acha o espaço que a fonte tem (o de Pacto do bruxo); a inata leva o dela.
  const guide = useMemo(
    () => getSpellGuide(draft, state, { casterKey, spellId: spell.id, ...(castLevel ? { castLevel } : {}) }, rollGuide),
    [draft, state, casterKey, castLevel, spell.id, rollGuide],
  )
  return (
    <>
      <p className={KICKER}>{[describeSpellKind(spell), source].filter(Boolean).join(' · ')}</p>
      <GainList items={describeSpellRows(spell)} />
      {notes.map(note => <Note key={note}>{note}</Note>)}
      {guide && spellGuideRolls(guide).length > 0 && (
        <Section title="O que rolar" level={3}>
          <SpellRecipe guide={guide} openRecipe={openRecipe} />
        </Section>
      )}
      <RuleText text={spell.description} className={TEXT} headingClassName={TEXT_HEADING} />
    </>
  )
}

/**
 * A folha de uma regra: o tipo, os fatos dela (a escolha feita na característica, com o rótulo da
 * Revisão; o gatilho da reação) e o texto, o do livro ou o resumo dos dados.
 */
function TextRuleBody({ detail }: { detail: Extract<RuleDetail, { kind: 'text' }> }) {
  return (
    <>
      {detail.kicker && <p className={KICKER}>{detail.kicker}</p>}
      {detail.facts.map(fact => (
        <p key={fact.label} className={TEXT}>
          {fact.label}: <strong className="font-semibold">{fact.value}</strong>
        </p>
      ))}
      <RuleText text={detail.text} className={TEXT} headingClassName={TEXT_HEADING} />
    </>
  )
}

/**
 * O corpo da folha de uma linha da aba Regras, só leitura, sem o invólucro (`RuleSheet`): o mesmo
 * corpo entra em outra folha quando a tela juntar as folhas do jogo numa só.
 */
export function RuleSheetBody({ entry, context }: { entry: RuleEntry; context: RuleSheetContext }) {
  return (
    <div className="grid gap-4" data-testid="rule-sheet">
      {entry.detail.kind === 'spell'
        ? <SpellRuleBody detail={entry.detail} context={context} />
        : <TextRuleBody detail={entry.detail} />}
    </div>
  )
}
