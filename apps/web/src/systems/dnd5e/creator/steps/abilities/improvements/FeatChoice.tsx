import type { AbilityScore } from '@rpg/rules/systems/dnd5e/types/race'
import { Button } from '../../../../../../core/ui/actions/Button'
import { ChoiceFocus } from '../../../../../../core/ui/choice/ChoiceFocus'
import { ChoiceGroup } from '../../../../../../core/ui/choice/ChoiceGroup'
import { describeChoiceCounter } from '../../../../../../core/ui/choice/choiceCounter'
import { Callout } from '../../../../../../core/ui/content/Callout'
import { Note } from '../../../../../../core/ui/content/Note'
import { RuleText } from '../../../../ui/RuleText'
import { toChoiceItems } from '../../../../../../core/ui/creator/choiceItems'
import { SearchPicker, type SearchTexts } from '../../../../../../core/ui/creator/SearchPicker'
import type { StepOption } from '../../../../../../core/ui/creator/stepOption'
import { AbilityPicks } from './AbilityPicks'
import type { AbilityPicksView, ChosenFeatView, FeatSubChoiceView } from './featView'
import type { FeatPart } from './improvementsView'

const FEAT_TEXTS: SearchTexts = {
  label: 'Buscar talento',
  hint: 'Pelo nome ou por uma palavra do texto ("iniciativa", "escudo").',
  found: count => (count === 0 ? 'Nenhum talento encontrado.' : count === 1 ? '1 talento encontrado.' : `${count} talentos encontrados.`),
  more: count => `${count === 1 ? 'Mais 1 talento' : `Mais ${count} talentos`}: busque pelo nome ou por uma palavra do texto.`,
}

/** O texto do talento na lista, cortado em três linhas: o inteiro aparece com o talento escolhido. */
function featItems(options: readonly StepOption[]) {
  return toChoiceItems(options).map(item => ({ ...item, line: item.line != null ? <span className="line-clamp-3">{item.line}</span> : undefined }))
}

const isPicksPending = (picks: AbilityPicksView) =>
  describeChoiceCounter(picks.counter, picks.items.some(item => item.checked && item.reason !== undefined)).state !== 'done'

/** O primeiro item que falta no talento escolhido: o repetido, o +1 ou uma das escolhas dele. */
function firstPending(part: FeatPart, chosen: ChosenFeatView): string | null {
  if (part.repeated) return 'repeated'
  if (chosen.increase && isPicksPending(chosen.increase)) return 'increase'
  return chosen.choices.find(choice => describeChoiceCounter(choice.counter, choice.needsChange).state !== 'done')?.key ?? null
}

export interface FeatChoiceProps {
  part: FeatPart
  /** O "Trocar de talento" voltou à lista. */
  browsing: boolean
  /** A lista e o escolhido trocaram de lugar por um toque: o foco vai ao que entrou. */
  moved: boolean
  /** O espaço é o item que falta: o "Resolver agora" vai ao ponto exato dele. */
  pendingTarget: boolean
  onBrowse: () => void
  onPick: (featId: string) => void
  onIncrease: (ability: AbilityScore) => void
  onChoice: (choice: FeatSubChoiceView, value: string) => void
}

/**
 * O talento de um espaço: a lista dos talentos do livro, com a busca, e, escolhido, só ele (o
 * protótipo: "escolheu, vê só o escolhido"), com o texto inteiro, o "Trocar de talento", o +1 e as
 * escolhas que ele abre nesta etapa. As que ele abre em outra etapa ficam numa nota.
 */
export function FeatChoice({ part, browsing, moved, pendingTarget, onBrowse, onPick, onIncrease, onChoice }: FeatChoiceProps) {
  const { chosen } = part
  if (!chosen || browsing) {
    return (
      <div data-pending-target={pendingTarget ? '' : undefined}>
        <SearchPicker
          label="Talentos"
          kind="radio"
          activation="manual"
          autoFocus={browsing && moved}
          options={part.options}
          onToggle={onPick}
          texts={FEAT_TEXTS}
          limit={Infinity}
          toItems={featItems}
        />
      </div>
    )
  }

  const target = pendingTarget ? firstPending(part, chosen) : null
  const mark = (key: string) => (target === key ? { 'data-pending-target': '' } : {})
  return (
    <ChoiceFocus name={chosen.name} changeLabel="Trocar de talento" onChange={onBrowse} headingLevel={5} size="heading" autoFocus={moved}>
      {part.repeated && (
        <div {...mark('repeated')}>
          <Callout title="Talento repetido." text={part.repeated}>
            <div>
              <Button onClick={onBrowse}>Escolher outro talento</Button>
            </div>
          </Callout>
        </div>
      )}
      {chosen.prerequisite && <p className="text-meta text-ink-faint">{chosen.prerequisite}</p>}
      <RuleText text={chosen.text} className="text-small text-ink-muted" headingClassName="mt-2.5 text-eyebrow text-ink-faint uppercase first:mt-0" />
      {chosen.fixedIncrease && <p className="text-small font-medium text-ink">{chosen.fixedIncrease}</p>}
      {chosen.increase && <AbilityPicks title="+1 do talento" picks={chosen.increase} pendingTarget={target === 'increase'} onToggle={onIncrease} />}
      {chosen.choices.map(choice => (
        <div key={choice.key} {...mark(choice.key)}>
          <ChoiceGroup
            title={choice.title}
            headingLevel={5}
            counter={choice.counter}
            needsChange={choice.needsChange}
            description={choice.description}
            kind={choice.kind}
            layout={choice.layout}
            activation="manual"
            limitReason={choice.limitReason}
            items={toChoiceItems(choice.options)}
            onToggle={value => onChoice(choice, value)}
          />
        </div>
      ))}
      {chosen.elsewhere && <Note>{chosen.elsewhere}</Note>}
    </ChoiceFocus>
  )
}
