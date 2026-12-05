import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { ReadyPanel } from '../../../../core/ui/creator/ReadyPanel'
import { AppShell } from '../../../../core/ui/shell/AppShell'
import { useCharacterStore } from '../../stores/characterStore'
import { useReadyView } from './useReadyView'

/**
 * A Ficha pronta (DESIGN.md, Ficha pronta; o protótipo, vReady), depois do "Concluir ficha": o selo,
 * o nome, o resumo e as saídas. "Jogar" abre o jogo; "Imprimir", a ficha imprimível, que volta para
 * cá; "Ajustar", a Revisão; e "Voltar aos personagens", a galeria. A ficha já está salva: o
 * "Concluir" a gravou (`conclude`).
 *
 * O selo carimba só na conclusão (`stamp`); na volta da impressão, ele já está no lugar. O foco vai ao
 * nome nas duas, porque o botão tocado ficou na tela de antes.
 */
export function ReadyScreen({ stamp, onAdjust }: { stamp: boolean; onAdjust: () => void }) {
  const view = useReadyView()
  const currentId = useCharacterStore(state => state.currentId)
  const playCharacter = useCharacterStore(state => state.playCharacter)
  const goToPrint = useCharacterStore(state => state.goToPrint)
  const goToGallery = useCharacterStore(state => state.goToGallery)
  return (
    <AppShell>
      <ReadyPanel name={view.name} summary={view.summary} stamp={stamp} autoFocus>
        {view.canPlay && currentId && (
          <Button variant="primary" block onClick={() => playCharacter(currentId)}>
            Jogar
          </Button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={goToPrint}>Imprimir</Button>
          <Button onClick={onAdjust}>Ajustar</Button>
        </div>
        <LinkButton className="justify-self-center" onClick={goToGallery}>
          Voltar aos personagens
        </LinkButton>
      </ReadyPanel>
    </AppShell>
  )
}
