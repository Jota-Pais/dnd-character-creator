import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { Card } from '../../../../../core/ui/content/Card'
import { Note } from '../../../../../core/ui/content/Note'
import { ReviewSection } from '../../../../../core/ui/creator/ReviewSection'
import { Disclosure } from '../../../../../core/ui/navigation/Disclosure'
import type { ReviewSectionView } from './useReviewStepView'

/** O que vem embaixo do resumo: os avisos que não travam e, na seção longa, o resto, fechado. */
function SectionDetails({ section }: { section: ReviewSectionView }) {
  return (
    <div className="grid gap-1.5 pt-1.5">
      {section.notes.map(note => (
        <Note key={note}>{note}</Note>
      ))}
      {section.more.length > 0 && (
        <Disclosure label={section.moreLabel}>
          <ul className="grid gap-1 text-small text-ink-muted">
            {section.more.map((line, index) => (
              <li key={`${index}-${line}`}>{line}</li>
            ))}
          </ul>
        </Disclosure>
      )}
    </div>
  )
}

/**
 * As respostas, uma seção por etapa que aparece (DESIGN.md, Revisão): o resumo do escolhido, o que
 * falta em `warning`, os avisos e o "Alterar", que leva à etapa e volta.
 */
export function ReviewAnswers({ sections, onChange }: { sections: readonly ReviewSectionView[]; onChange: (step: CreatorStep) => void }) {
  return (
    <Card list>
      {sections.map(section => (
        <ReviewSection
          key={section.step}
          title={section.title}
          pending={section.pending}
          onChange={() => onChange(section.step)}
          details={section.notes.length > 0 || section.more.length > 0 ? <SectionDetails section={section} /> : undefined}
        >
          {section.summary.map((line, index) => (
            <span key={`${index}-${line}`} className="block">
              {line}
            </span>
          ))}
          {section.missing && <span className="block">{section.missing}</span>}
        </ReviewSection>
      ))}
    </Card>
  )
}
