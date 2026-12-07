import { VERSATILITY_NEX } from '@rpg/rules/systems/ordem/utils/progressionUtils'
import { Button } from '../../../../../core/ui/actions/Button'
import { useCatalogFocus } from '../../../../../core/ui/choice/catalogFocus'
import { Callout } from '../../../../../core/ui/content/Callout'
import { Note } from '../../../../../core/ui/content/Note'
import { ChangeDialog } from '../../../../../core/ui/creator/ChangeDialog'
import { StepIntro } from '../../../../../core/ui/creator/StepIntro'
import { StepSection } from '../../../../../core/ui/creator/StepSection'
import { useOrdemStore } from '../../../stores/characterStore'
import type { StepBodyProps } from '../types'
import { ReadingSheet } from '../common/ReadingSheet'
import type { PowerSlotView } from './powerView'
import { PowerSlot } from './PowerSlot'
import { TrilhaCatalog } from './TrilhaCatalog'
import { TrilhaFocus } from './TrilhaFocus'
import { trilhaReading } from './trilhaView'
import { useProgressionActions } from './useProgressionActions'
import { useProgressionStepView } from './useProgressionStepView'
import { VersatilitySection } from './VersatilitySection'

/**
 * A etapa Trilha e poderes (o redesenho Grimório, C5): a trilha do NEX 10% (a lista, e, escolhida,
 * só ela, com o que dá em cada NEX), um espaço por poder de classe que o NEX alcança e a Versatilidade
 * do NEX 50%, cada um numa seção que abre e fecha, com o elemento dos poderes que o pedem. O que esses
 * poderes abrem em outra etapa (o Transcender, as perícias do Treinamento, o ritual predileto) fica
 * numa nota, com a etapa dona.
 *
 * O foco: ao abrir, a etapa não o toma. Depois de um toque que troca a tela, ele vai ao que entrou no
 * lugar: o nome da trilha ou do poder escolhido, ou o marcado na lista do "Trocar"; a seção que se
 * completa fecha e leva o foco ao botão dela (`CollapsibleChoice`). O botão até outra etapa vai pelo
 * `goToStep` do store: o `onOpenStep` é só da Revisão.
 */
export function ProgressionStep({ help, pending }: StepBodyProps) {
  const view = useProgressionStepView(help)
  const goToStep = useOrdemStore(state => state.goToStep)
  const actions = useProgressionActions()
  // A lista das trilhas aberta pelo "Trocar de trilha", e quem leva o foco depois de um toque.
  const { browsing, moved, browse, showChosen } = useCatalogFocus()
  const target = pending.length > 0 ? view.firstPending : null

  if (view.missing) {
    return (
      <div className="grid gap-6">
        <StepIntro title="Escolha a trilha e os poderes" />
        <Callout title={view.missing.title} text="A trilha e os poderes vêm da classe.">
          <div data-pending-target={pending.length > 0 ? '' : undefined}>
            <Button onClick={() => goToStep('class')}>{view.missing.button}</Button>
          </div>
        </Callout>
      </div>
    )
  }

  function pickTrilha(trilhaId: string) {
    actions.pickTrilha(trilhaId)
    showChosen()
  }

  const readTrilha = (trilhaId: string, firstOnly = false) => actions.read(trilhaReading(trilhaId, firstOnly))
  const toSkills = () => goToStep('skills')
  // Uma lista por vez: com a trilha ou um poder por fazer, os outros espaços que faltam esperam
  // fechados, e cada um se abre quando chega a vez dele.
  const queued = (key: string) => view.firstPending !== null && view.firstPending !== key
  const slot = (part: PowerSlotView) => (
    <PowerSlot
      key={part.key}
      view={part}
      classLabel={view.className}
      pendingTarget={target === part.key}
      queued={queued(part.key)}
      onPick={(powerId, then) => actions.pickPower(part.slot ?? 0, powerId, then)}
      onElement={value => actions.pickParam(part.key, value)}
      onRead={actions.read}
    />
  )

  const trilha = view.trilha
  const focus = browsing ? null : trilha?.focus ?? null
  const hasPowers = view.slots.length > 0 || view.versatility !== null
  return (
    <div className="grid gap-6">
      {view.early && <StepIntro title="Ainda não há trilha" lead={view.early} />}
      {trilha &&
        (focus ? (
          <TrilhaFocus
            focus={focus}
            help={trilha.help}
            pendingTarget={target === 'trilha'}
            autoFocus={moved}
            onBrowse={browse}
            onSkills={toSkills}
          />
        ) : (
          <TrilhaCatalog view={trilha} pendingTarget={target === 'trilha'} autoFocus={moved} onPick={pickTrilha} onRead={id => readTrilha(id)} />
        ))}
      {hasPowers && (
        <StepSection title="Poderes por NEX">
          <div className="grid gap-1">
            {view.slots.filter(part => part.nex < VERSATILITY_NEX).map(slot)}
            {view.versatility && (
              <VersatilitySection
                view={view.versatility}
                classLabel={view.className}
                pendingTarget={target === 'versatility'}
                queued={queued('versatility')}
                onPickPower={(powerId, then) => actions.pickVersatility({ kind: 'power', powerId }, then)}
                onPickTrilha={(trilhaId, then) => actions.pickVersatility({ kind: 'trilha', trilhaId }, then)}
                onElement={value => actions.pickParam('versatility', value)}
                onRead={actions.read}
                onReadTrilha={id => readTrilha(id, true)}
                onSkills={toSkills}
              />
            )}
            {view.slots.filter(part => part.nex > VERSATILITY_NEX).map(slot)}
          </div>
        </StepSection>
      )}
      {view.dormant && <Note>{view.dormant}</Note>}
      <ChangeDialog asking={actions} />
      {actions.reading && <ReadingSheet reading={actions.reading} onClose={actions.closeReading} />}
    </div>
  )
}
