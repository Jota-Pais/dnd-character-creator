import { Button } from '../../../../core/ui/actions/Button'
import { LinkButton } from '../../../../core/ui/actions/LinkButton'
import { ReadyPanel } from '../../../../core/ui/creator/ReadyPanel'
import { AppShell } from '../../../../core/ui/shell/AppShell'
import { useOrdemStore } from '../../stores/characterStore'
import { useReadyView } from './useReadyView'

/**
 * A Ficha pronta do Ordem (DESIGN.md, Ficha pronta), depois do "Concluir ficha": o selo, o nome, o
 * resumo e as saídas. O Ordem ainda não tem o modo de jogo, então o botão de ouro é o "Imprimir", que
 * abre a ficha imprimível e volta para cá; "Ajustar" leva à Revisão; e "Voltar aos personagens", à
 * galeria. A ficha já está salva: o "Concluir" a gravou (`conclude`).
 *
 * O selo carimba só na conclusão (`stamp`); na volta da impressão, ele já está no lugar. O foco vai ao
 * nome nas duas, porque o botão tocado ficou na tela de antes.
 */
export function ReadyScreen({ stamp, onAdjust }: { stamp: boolean; onAdjust: () => void }) {
  const view = useReadyView()
  const goToPrint = useOrdemStore(state => state.goToPrint)
  const goToGallery = useOrdemStore(state => state.goToGallery)
  return (
    <AppShell>
      <ReadyPanel name={view.name} summary={view.summary} stamp={stamp} autoFocus>
        <Button variant="primary" block onClick={goToPrint}>
          Imprimir
        </Button>
        <Button block onClick={onAdjust}>
          Ajustar
        </Button>
        <LinkButton className="justify-self-center" onClick={goToGallery}>
          Voltar aos personagens
        </LinkButton>
      </ReadyPanel>
    </AppShell>
  )
}
