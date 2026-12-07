import { Button } from '../../../../../core/ui/actions/Button'
import { ChoiceFocus } from '../../../../../core/ui/choice/ChoiceFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { FeatureList } from '../../../../../core/ui/content/FeatureList'
import { Note } from '../../../../../core/ui/content/Note'
import { withPeriod } from '../common/powerOption'
import { TrilhaOptions } from './TrilhaCatalog'
import { TrilhaIssueCallout } from './TrilhaIssueCallout'
import type { VersatilityView } from './versatilityView'

export interface VersatilityTrilhaProps {
  view: VersatilityView
  browsing: boolean
  moved: boolean
  /** A Versatilidade é o item que falta: a lista, ou o aviso da trilha que não vale. */
  pendingTarget: boolean
  onBrowse: () => void
  onPick: (trilhaId: string) => void
  onRead: (trilhaId: string) => void
  onSkills: () => void
}

/**
 * O 1º poder de outra trilha, na Versatilidade: a lista das trilhas da classe menos a sua, cada uma
 * com a habilidade do NEX 10%; escolhida, só ela, com o "Trocar de trilha" e o que ela dá.
 */
export function VersatilityTrilha({ view, browsing, moved, pendingTarget, onBrowse, onPick, onRead, onSkills }: VersatilityTrilhaProps) {
  const trilha = view.saved === 'trilha' ? view.trilha : null
  if (!trilha || browsing) {
    return (
      <div data-pending-target={pendingTarget ? '' : undefined}>
        <TrilhaOptions
          label="Trilhas para a Versatilidade"
          options={view.trilhaOptions}
          autoFocus={browsing && moved}
          onPick={onPick}
          onRead={onRead}
        />
      </div>
    )
  }

  return (
    <ChoiceFocus name={trilha.name} changeLabel="Trocar de trilha" onChange={onBrowse} headingLevel={5} size="heading" autoFocus={moved}>
      <p className="font-sans text-small text-ink-muted">{trilha.lead}</p>
      {trilha.requirement && <p className="font-sans text-meta text-ink-faint">Requisito: {withPeriod(trilha.requirement)}</p>}
      {trilha.issue && (
        <TrilhaIssueCallout issue={trilha.issue} pendingTarget={pendingTarget && view.pending === 'issue'} onBrowse={onBrowse} onSkills={onSkills} />
      )}
      {trilha.sameAsMain && (
        <Callout title="Escolha outra trilha." text={trilha.sameAsMain}>
          <div>
            <Button onClick={onBrowse}>Escolher outra trilha</Button>
          </div>
        </Callout>
      )}
      {trilha.feature && <FeatureList items={[trilha.feature]} />}
      {trilha.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
    </ChoiceFocus>
  )
}
