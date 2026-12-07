import { useEffect, useRef, useState, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { useBackHandler, useStepPath } from '../../navigation/back'
import { useDeviceStore } from '../../stores/deviceStore'
import { ChangeAnnouncer } from '../layers/ChangeAnnouncer'
import { LiveRegion } from '../layers/LiveRegion'
import { Sheet } from '../layers/Sheet'
import { useScreenEscape } from '../layers/layerStack'
import { AppShell } from '../shell/AppShell'
import { ListDetail } from '../shell/ListDetail'
import { Page } from '../shell/Page'
import { describeMissing, type CreatorView } from './creatorView'
import { PendingList } from './PendingList'
import { StepList } from './StepList'
import { WizardFooter } from './WizardFooter'
import { WizardHeader, type WizardHeaderHandle } from './WizardHeader'

/** O que o corpo da etapa aberta recebe da casca. */
export type CreatorStepRenderProps<Step extends string> = {
  step: Step
  /** O que falta na etapa, item a item: a etapa marca o primeiro (`data-pending-target`). */
  pending: readonly string[]
  /** A Ajuda do topo: ligada, a etapa mostra a sugestão, com a conta. */
  help: boolean
  /** O botão de ouro do rodapé, para o Enter de um campo, como o do nome. */
  onContinue: () => void
  /** O "Alterar" e o "Resolver" da Revisão: a etapa, com o "Voltar à Revisão" no rodapé. */
  onOpenStep: (step: Step) => void
}

export interface CreatorShellProps<Step extends string> {
  view: CreatorView<Step>
  /** A Ficha pronta, no lugar do criador, depois do "Concluir ficha". */
  ready: boolean
  goToStep: (step: Step, options?: { fromReview?: boolean }) => void
  goToGallery: () => void
  /** Grava a ficha e liga a Ficha pronta (`ready`). */
  conclude: () => void
  /** A frase embaixo da lista de etapas, na folha: que etapa some, e quando. */
  stepsNote: string
  /** A Ficha pronta do sistema. `stamp`: o selo carimba (só na conclusão). `onAdjust`: volta à Revisão. */
  ReadyScreen: ComponentType<{ stamp: boolean; onAdjust: () => void }>
  /** O corpo da etapa aberta: a tela de cada etapa do sistema. */
  StepBody: ComponentType<CreatorStepRenderProps<Step>>
}

/**
 * A casca do criador, a mesma nos dois sistemas (DESIGN.md, Etapa do criador; o redesenho
 * Grimório): o topo com a etapa e "N de M", que abre a lista de etapas, a Ajuda e o "✕"; a etapa
 * aberta, com a lista ao lado no computador; e o rodapé com o que falta, o "Voltar" e o botão de
 * ouro, que nunca fica morto. Cada sistema dá a vista (`getCreatorView` sobre o modelo dele), o
 * store e as telas: a etapa e a Ficha pronta.
 *
 * O voltar: o "←" do topo, o Esc e o voltar do Android refazem o caminho desta visita
 * (`useStepPath`), e da primeira etapa que se abriu vão aos personagens; o "Voltar" do rodapé vai à
 * etapa anterior do fluxo, ou à Revisão, para quem veio do "Alterar".
 *
 * O "Concluir ficha" grava a ficha e mostra a Ficha pronta (`ready`), no lugar do criador: o selo
 * carimba ali, e o voltar dela vai aos personagens. O "Ajustar" volta à Revisão.
 */
export function CreatorShell<Step extends string>({
  view, ready, goToStep, goToGallery, conclude, stepsNote, ReadyScreen, StepBody,
}: CreatorShellProps<Step>) {
  const help = useDeviceStore(state => state.creatorHelp)
  const updateDevice = useDeviceStore(state => state.update)
  const body = useRef<HTMLDivElement>(null)
  const header = useRef<WizardHeaderHandle>(null)
  const [layer, setLayer] = useState<'steps' | 'pending' | null>(null)
  // O "Falta resolver…" da Revisão: fica nela, e some ao sair.
  const [status, setStatus] = useState<{ step: Step | null; text: string; turn: number }>({ step: null, text: '', turn: 0 })
  // O selo da Ficha pronta carimba só quando ela vem do "Concluir"; na volta da impressão, já está lá.
  const [stamp, setStamp] = useState(false)

  const cameFrom = useStepPath(view.step)
  function back() {
    if (ready) return goToGallery()
    const previous = cameFrom()
    if (previous) goToStep(previous)
    else goToGallery()
  }
  useBackHandler(back)
  useScreenEscape(back)

  function primary() {
    const action = view.primary
    if (action.kind === 'step') goToStep(action.step)
    else if (action.kind === 'pending') setLayer('pending')
    else if (action.kind === 'conclude') {
      setStamp(true)
      setStatus(current => ({ step: null, text: '', turn: current.turn }))
      conclude()
    }
    else setStatus(current => ({ step: view.step, text: describeMissing(action.missing), turn: current.turn + 1 }))
  }

  // O "Alterar" e o "Resolver" da Revisão, e o "Ajustar" da Ficha pronta: o botão tocado some com a
  // troca. A etapa que pega o foco ao abrir (o nome) fica com ele; nas outras, ele vai ao título do
  // topo, que diz a etapa nova, e não cai no body.
  function openWithFocus(step: Step, fromReview: boolean) {
    flushSync(() => goToStep(step, { fromReview }))
    const active = document.activeElement
    if (!active || active === document.body || !active.isConnected) header.current?.focusTitle()
  }

  // A troca que vem de dentro da etapa (o Enter do nome, o "Escolher a classe" das Perícias): o
  // controle tocado some com ela, e o foco cairia no body. Ele vai ao título do topo, que diz a etapa
  // nova. A etapa que pega o foco ao abrir (o nome) já o tem quando isto roda, e o que fica no lugar
  // (o botão de ouro, a lista ao lado) continua com ele.
  const shownStep = useRef(view.step)
  useEffect(() => {
    if (shownStep.current === view.step) return
    shownStep.current = view.step
    const active = document.activeElement
    if (!active || active === document.body || !active.isConnected) header.current?.focusTitle()
  }, [view.step])

  function selectStep(step: Step) {
    setLayer(null)
    goToStep(step)
  }

  const next = view.next

  if (ready) return <ReadyScreen stamp={stamp} onAdjust={() => openWithFocus(view.review, false)} />

  return (
    <AppShell
      header={
        <WizardHeader
          ref={header}
          stepName={view.stepName}
          stepNumber={view.stepNumber}
          stepCount={view.stepCount}
          done={view.done}
          total={view.total}
          onBack={back}
          onOpenSteps={() => setLayer('steps')}
          help={{ on: help, onChange: on => updateDevice({ creatorHelp: on }) }}
          onClose={goToGallery}
        />
      }
      footer={
        <WizardFooter
          pending={view.footerPending}
          primaryLabel={view.primaryLabel}
          onPrimary={primary}
          onBack={() => (view.footerBack ? goToStep(view.footerBack) : goToGallery())}
        />
      }
    >
      <Page size="wide">
        <ChangeAnnouncer text={`${view.stepName}, etapa ${view.stepNumber} de ${view.stepCount}`} />
        <ListDetail
          mobile="detail"
          list={<StepList items={view.items} label="Etapas da ficha, ao lado da etapa" onSelect={step => goToStep(step)} />}
          detail={
            // A região viva fica montada vazia e, vazia, não abre espaço: a margem é do texto.
            <div ref={body} className="grid content-start">
              <LiveRegion status turn={status.turn} className="text-small text-warning [&:not(:empty)]:mb-4.5">
                {status.step === view.step && status.text}
              </LiveRegion>
              <div className="grid content-start gap-4.5">
                {/* A etapa nova monta do zero: o que era só da tela (uma folha aberta, uma busca) não passa para ela. */}
                <StepBody
                  key={view.step}
                  step={view.step}
                  pending={view.pending}
                  help={help}
                  onContinue={primary}
                  onOpenStep={step => openWithFocus(step, true)}
                />
              </div>
            </div>
          }
        />
      </Page>
      {layer === 'steps' && (
        <Sheet title="Etapas" onClose={() => setLayer(null)}>
          <div className="grid gap-3">
            <StepList items={view.items} onSelect={selectStep} />
            <p className="text-meta text-ink-faint">{stepsNote}</p>
          </div>
        </Sheet>
      )}
      {layer === 'pending' && (
        <PendingList
          items={view.pending}
          onClose={() => setLayer(null)}
          onSkip={next ? () => goToStep(next) : undefined}
          root={body}
        />
      )}
    </AppShell>
  )
}
