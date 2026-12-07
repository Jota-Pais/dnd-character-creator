import { Note } from '../../../../../core/ui/content/Note'
import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { useOrdemStore } from '../../../stores/characterStore'
import { ReadingSheet } from '../common/ReadingSheet'
import type { StepBodyProps } from '../types'
import { AffinitySection } from './AffinitySection'
import { SourceSection } from './SourceSection'
import { useParanormalActions } from './useParanormalActions'
import { useParanormalStepView } from './useParanormalStepView'

/**
 * A etapa Poderes paranormais (o redesenho Grimório, C5): uma seção que abre e fecha por fonte de
 * poder (os Traços do Outro Lado da origem, cada Transcender e o da Versatilidade), na ordem em que o
 * agente as ganha, e a afinidade do NEX 50% entre elas. Cada poder escolhido mostra o elemento, a linha
 * Afinidade e a escolha que ele abre; o ritual do Aprender Ritual fica numa nota, com a etapa Rituais.
 *
 * O foco: ao abrir, a etapa não o toma. Depois de um toque que troca a tela, ele vai ao que entrou no
 * lugar (o nome do poder escolhido, ou o marcado na lista do "Trocar"); a seção que se completa fecha e
 * leva o foco ao botão dela (`CollapsibleChoice`). O botão até a Classe vai pelo `goToStep` do store.
 */
export function ParanormalStep({ help, pending }: StepBodyProps) {
  const view = useParanormalStepView(help)
  const goToStep = useOrdemStore(state => state.goToStep)
  const actions = useParanormalActions()
  const target = pending.length > 0 ? view.firstPending : null
  // Uma lista por vez: com uma escolha por fazer, as outras que faltam esperam fechadas, e cada uma se
  // abre quando chega a vez dela.
  const queued = (key: string) => view.firstPending !== null && view.firstPending !== key

  return (
    <div className="grid gap-6">
      <StepIntro title={view.title} lead={view.lead || undefined} />
      {view.empty && <Note>{view.empty}</Note>}
      {view.sections.length > 0 && (
        <div className="grid gap-1">
          {view.sections.map(section =>
            section.kind === 'affinity' ? (
              <AffinitySection
                key="affinity"
                view={section.view}
                pendingTarget={target === 'affinity'}
                queued={queued('affinity')}
                onPick={actions.pickAffinity}
              />
            ) : (
              <SourceSection
                key={section.view.key}
                view={section.view}
                pendingTarget={target === section.view.key}
                queued={queued(section.view.key)}
                onPick={(powerId, then) => actions.pickPower(section.view.key, powerId, then)}
                onResist={value => actions.pickResist(section.view.key, value)}
                onTarget={(powerId, then) => actions.pickTarget(section.view.key, powerId, then)}
                onTargetParam={value => actions.pickTargetParam(section.view.key, value)}
                onRead={actions.read}
                onClass={() => goToStep('class')}
              />
            ),
          )}
        </div>
      )}
      {view.dormant && <Note>{view.dormant}</Note>}
      <ChangeDialog asking={actions} />
      {actions.reading && <ReadingSheet reading={actions.reading} onClose={actions.closeReading} />}
    </div>
  )
}
