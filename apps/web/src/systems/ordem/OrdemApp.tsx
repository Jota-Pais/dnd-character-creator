import { useEffect } from 'react'
import { useBackHandler } from '../../core/navigation/back'
import { useOrdemStore } from './stores/characterStore'
import { PrintScreen } from '../../core/ui/PrintScreen'
import { ordemSystem } from './index'
import { LegacyWizard } from './legacyCreator/LegacyWizard'
import { CreatorScreen } from './creator/CreatorScreen'

/**
 * O criador novo (o redesenho Grimório, C5), enquanto as etapas são montadas: só em desenvolvimento,
 * com `?criador-novo` no endereço. O de hoje continua sendo o do app até a troca.
 */
const NEW_CREATOR = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('criador-novo')

export function OrdemApp() {
  const view = useOrdemStore(state => state.view)
  const currentStep = useOrdemStore(state => state.currentStep)
  const name = useOrdemStore(state => state.draft.name)
  const exitPrint = useOrdemStore(state => state.exitPrint)

  const PrintableSheet = ordemSystem.PrintableSheet

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentStep, view])

  // Na tela de impressão, o título do documento vira o nome-padrão do PDF salvo.
  useEffect(() => {
    if (view !== 'print') return
    const previous = document.title
    document.title = `${name.trim() || 'Agente'} — Ordem Paranormal`
    return () => { document.title = previous }
  }, [view, name])

  // O voltar do Android (core/navigation/back.ts): a impressão volta à ficha. O do criador é dele (o
  // caminho desta visita).
  useBackHandler(view === 'print' ? exitPrint : null)

  if (view === 'print') return <PrintScreen Sheet={PrintableSheet} onBack={exitPrint} className="theme-ordem" />

  return NEW_CREATOR ? <CreatorScreen /> : <LegacyWizard />
}
