import { useEffect } from 'react'
import { useAppStore } from '../../../core/stores/appStore'
import { useBackHandler, useStepPath } from '../../../core/navigation/back'
import { WizardShell } from '../../../core/ui/wizard/WizardShell'
import { useOrdemStore } from '../stores/characterStore'
import { getSteps } from '../steps'
import simboloMaior from '../assets/simbolo-maior.webp'

/** O Símbolo Maior como máscara: pinta a área com a cor de fundo e recorta no desenho. */
const SIGIL_MASK = {
  maskImage: `url(${simboloMaior})`, WebkitMaskImage: `url(${simboloMaior})`,
  maskSize: 'contain', WebkitMaskSize: 'contain',
  maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat',
  maskPosition: 'center', WebkitMaskPosition: 'center',
} as const

/**
 * O criador de hoje do Ordem, até a troca pelo criador novo (o redesenho Grimório, C5): a casca
 * antiga com as dez etapas dela, o Esc e o voltar do Android.
 */
export function LegacyWizard() {
  const setActiveSystem = useAppStore(state => state.setActiveSystem)
  const currentStep = useOrdemStore(state => state.currentStep)
  const draft = useOrdemStore(state => state.draft)
  const name = draft.name
  const prevStep = useOrdemStore(state => state.prevStep)
  const goToStep = useOrdemStore(state => state.goToStep)
  const goToGallery = useOrdemStore(state => state.goToGallery)

  const steps = getSteps()
  const CurrentStepComponent = steps.find(s => s.id === currentStep)?.component
  // Navegação livre: toda etapa é alcançável a qualquer momento. O stepper deixa de ser um
  // trilho e passa a ser um mapa — o ✦ marca completude real do draft, não posição no fluxo.
  const completion = steps.map(s => s.isComplete(draft))
  const shellSteps = steps.map((s, i) => ({ id: s.id, label: s.title, complete: completion[i] }))
  // A Revisão fica fora da conta: ela só espelha as outras (ver getMissingSteps).
  const pendingCount = steps.filter((s, i) => s.id !== 'review' && !completion[i]).length

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      prevStep()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [prevStep])

  // O voltar do Android (core/navigation/back.ts): o criador refaz o caminho desta visita
  // (useStepPath): a etapa de onde se veio e, da primeira que se abriu, a galeria. A ficha aberta na
  // Revisão volta direto à galeria.
  const stepCameFrom = useStepPath(currentStep)
  useBackHandler(() => {
    const previous = stepCameFrom()
    if (previous) goToStep(previous)
    else goToGallery()
  })

  // O `.theme-ordem` reescreve os tokens de cor no escopo — a casca compartilhada é a mesma
  // do D&D e não sabe de que sistema se trata (handoff "Redesign Ordem").
  return (
    <div className="theme-ordem">
      <WizardShell
        systemLabel="ORDEM"
        systemSubtitle="Criador de Agente"
        logo={<div className="w-full h-full bg-current" style={SIGIL_MASK} />}
        watermark={<div className="w-full h-full bg-gold-500" style={SIGIL_MASK} />}
        characterSummary={name ? (
          <>
            Agente: <span className="font-fantasy font-semibold text-gold-300">{name}</span> · NEX {draft.nex}%
          </>
        ) : undefined}
        steps={shellSteps}
        currentStepId={currentStep}
        pendingCount={pendingCount}
        onStepClick={id => goToStep(id as typeof currentStep)}
        onGallery={goToGallery}
        galleryLabel="Meus agentes"
        onSwitchSystem={() => setActiveSystem(null)}
      >
        {CurrentStepComponent && <CurrentStepComponent />}
      </WizardShell>
    </div>
  )
}
