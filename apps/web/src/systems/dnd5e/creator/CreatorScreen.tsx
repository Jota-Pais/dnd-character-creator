import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { CreatorStep } from '@rpg/rules/systems/dnd5e/utils/creatorSteps'
import { useBackHandler, useStepPath } from '../../../core/navigation/back'
import { useDeviceStore } from '../../../core/stores/deviceStore'
import { PendingList } from '../../../core/ui/creator/PendingList'
import { StepList } from '../../../core/ui/creator/StepList'
import { WizardFooter } from '../../../core/ui/creator/WizardFooter'
import { WizardHeader, type WizardHeaderHandle } from '../../../core/ui/creator/WizardHeader'
import { ChangeAnnouncer } from '../../../core/ui/layers/ChangeAnnouncer'
import { LiveRegion } from '../../../core/ui/layers/LiveRegion'
import { Sheet } from '../../../core/ui/layers/Sheet'
import { useScreenEscape } from '../../../core/ui/layers/layerStack'
import { AppShell } from '../../../core/ui/shell/AppShell'
import { ListDetail } from '../../../core/ui/shell/ListDetail'
import { Page } from '../../../core/ui/shell/Page'
import { useCharacterStore } from '../stores/characterStore'
import { ReadyScreen } from './ready/ReadyScreen'
import { StepBody } from './steps/StepBody'
import { describeMissing, useCreatorView } from './useCreatorView'

/**
 * O criador do D&D (DESIGN.md, Etapa do criador; o redesenho Grimório, C4): o topo com a etapa e
 * "N de M", que abre a lista de etapas, a Ajuda e o "✕"; a etapa aberta, com a lista ao lado no
 * computador; e o rodapé com o que falta, o "Voltar" e o botão de ouro, que nunca fica morto.
 *
 * O voltar: o "←" do topo, o Esc e o voltar do Android refazem o caminho desta visita
 * (`useStepPath`), e da primeira etapa que se abriu vão aos personagens; o "Voltar" do rodapé vai à
 * etapa anterior do fluxo, ou à Revisão, para quem veio do "Alterar".
 *
 * O "Concluir ficha" grava a ficha e mostra a Ficha pronta (`ready`), no lugar do criador: o selo
 * carimba ali, e o voltar dela vai aos personagens. O "Ajustar" volta à Revisão.
 */
export function CreatorScreen() {
  const view = useCreatorView()
  const goToStep = useCharacterStore(state => state.goToStep)
  const goToGallery = useCharacterStore(state => state.goToGallery)
  const conclude = useCharacterStore(state => state.conclude)
  const ready = useCharacterStore(state => state.ready)
  const help = useDeviceStore(state => state.creatorHelp)
  const updateDevice = useDeviceStore(state => state.update)
  const body = useRef<HTMLDivElement>(null)
  const header = useRef<WizardHeaderHandle>(null)
  const [layer, setLayer] = useState<'steps' | 'pending' | null>(null)
  // O "Falta resolver…" da Revisão: fica nela, e some ao sair.
  const [status, setStatus] = useState<{ step: CreatorStep | null; text: string; turn: number }>({ step: null, text: '', turn: 0 })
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
  function openWithFocus(step: CreatorStep, fromReview: boolean) {
    flushSync(() => goToStep(step, { fromReview }))
    const active = document.activeElement
    if (!active || active === document.body || !active.isConnected) header.current?.focusTitle()
  }

  function selectStep(step: CreatorStep) {
    setLayer(null)
    goToStep(step)
  }

  const next = view.next

  if (ready) return <ReadyScreen stamp={stamp} onAdjust={() => openWithFocus('review', false)} />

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
            <p className="text-meta text-ink-faint">Etapa que não se aplica ao personagem não aparece (Magias, para quem não conjura).</p>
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
