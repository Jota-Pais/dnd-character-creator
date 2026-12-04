import { useEffect } from 'react'
import { useBackHandler } from '../../core/navigation/back'
import { useCharacterStore } from './stores/characterStore'
import { PrintScreen } from '../../core/ui/PrintScreen'
import { dnd5eSystem } from './index'
import { PlayScreen } from './play/PlayScreen'
import { LegacyWizard } from './legacyCreator/LegacyWizard'
import { CreatorScreen } from './creator/CreatorScreen'

/**
 * O criador novo (o redesenho Grimório, C4) convive com o de hoje até a troca: só no `npm run dev`,
 * em /?criador-novo. No build de produção, o import.meta.env.DEV vale false.
 */
const NEW_CREATOR = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('criador-novo')

export function Dnd5eApp() {
  const view = useCharacterStore(state => state.view)
  const currentStep = useCharacterStore(state => state.currentStep)
  const name = useCharacterStore(state => state.draft.name)
  const exitPrint = useCharacterStore(state => state.exitPrint)
  const exitPlay = useCharacterStore(state => state.exitPlay)

  const PrintableSheet = dnd5eSystem.PrintableSheet

  useEffect(() => {
    // No modo de jogo, direto ao topo: o cabeçalho e os vitais não podem abrir cortados pela
    // rolagem que sobrou da galeria (o suave pode ser interrompido pela troca de tela).
    if (view === 'play') window.scrollTo(0, 0)
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentStep, view])

  // Na tela de impressão, o título do documento vira o nome-padrão do PDF salvo.
  useEffect(() => {
    if (view !== 'print') return
    const previous = document.title
    document.title = `${name.trim() || 'Personagem'} — D&D 5e`
    return () => { document.title = previous }
  }, [view, name])

  // O voltar do Android (core/navigation/back.ts): o jogo volta à galeria, como o "← Personagens"; a
  // impressão, à ficha. O do criador é dele (o caminho desta visita).
  useBackHandler(view === 'play' ? exitPlay : view === 'print' ? exitPrint : null)

  // Modo de jogo: tela própria (a ficha não é editada aqui).
  if (view === 'play') return <PlayScreen />

  if (view === 'print') return <PrintScreen Sheet={PrintableSheet} onBack={exitPrint} />

  return NEW_CREATOR ? <CreatorScreen /> : <LegacyWizard />
}
