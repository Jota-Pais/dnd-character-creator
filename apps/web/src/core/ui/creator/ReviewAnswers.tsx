import { Card } from '../content/Card'
import { Note } from '../content/Note'
import { Disclosure } from '../navigation/Disclosure'
import { ReviewSection } from './ReviewSection'
import type { ReviewSectionView } from './reviewSectionView'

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
 * As respostas da Revisão (DESIGN.md, Revisão), nas duas fichas: uma seção por etapa que aparece, com
 * o resumo do escolhido, o que falta em `warning`, os avisos que não travam e o "Alterar", que leva à
 * etapa e volta. As seções saem de `buildReviewSection`.
 */
export function ReviewAnswers<S extends string>({
  sections,
  onChange,
}: {
  sections: readonly ReviewSectionView<S>[]
  onChange: (step: S) => void
}) {
  return (
    <Card list>
      {sections.map(section => (
        <ReviewSection
          key={section.step}
          title={section.title}
          missing={section.missing}
          onChange={() => onChange(section.step)}
          details={section.notes.length > 0 || section.more.length > 0 ? <SectionDetails section={section} /> : undefined}
        >
          {/* Sem o resumo, nada: a lista vazia abriria o parágrafo do `ReviewSection` vazio. */}
          {section.summary.length > 0 &&
            section.summary.map((line, index) => (
              <span key={`${index}-${line}`} className="block">
                {line}
              </span>
            ))}
        </ReviewSection>
      ))}
    </Card>
  )
}
