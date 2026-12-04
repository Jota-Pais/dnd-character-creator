import { CardButton } from '../../../../../core/ui/actions/CardButton'
import { Sheet } from '../../../../../core/ui/layers/Sheet'
import type { AddableClass } from './multiclassView'

export interface AddClassSheetProps {
  /** A frase de abertura: de onde vem o nível da classe nova e o pré-requisito. */
  intro: string
  classes: AddableClass[]
  onPick: (classId: string) => void
  onClose: () => void
}

/**
 * A folha "Adicionar classe" (fluxo F3): um cartão por classe que ainda não está na ficha, com o
 * pré-requisito e o que ela dá ao entrar. O toque adiciona a classe com 1 nível e fecha a folha; o
 * foco vai ao nome dela, que entrou na etapa.
 */
export function AddClassSheet({ intro, classes, onPick, onClose }: AddClassSheetProps) {
  return (
    <Sheet title="Adicionar classe" onClose={onClose}>
      <p className="text-small text-ink-muted">{intro}</p>
      <ul className="mt-4 grid gap-2">
        {classes.map(item => (
          <li key={item.id}>
            <CardButton name={item.name} line={item.line} onClick={() => onPick(item.id)} />
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
