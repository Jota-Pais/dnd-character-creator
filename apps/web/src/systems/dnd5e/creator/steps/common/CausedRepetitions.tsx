import { Button } from '../../../../../core/ui/actions/Button'
import { Callout } from '../../../../../core/ui/content/Callout'

export interface CausedRepetitionsProps {
  /** As frases de `getCausedRepetitions`, uma por escolha repetida. */
  texts: readonly string[]
  /** Vai à etapa Perícias e idiomas, onde se troca. */
  onResolve: () => void
}

/**
 * O aviso, na etapa da raça ou do antecedente, da escolha de outra fonte que ela passou a repetir, com
 * o caminho para trocar lá (DESIGN.md, Etapa do criador). Quem trava é a etapa Perícias e idiomas, com
 * a pendência; este aviso não trava nada.
 */
export function CausedRepetitions({ texts, onResolve }: CausedRepetitionsProps) {
  if (texts.length === 0) return null
  return (
    <Callout title="Escolha repetida." text={texts.length === 1 ? `${texts[0]}.` : undefined}>
      {texts.length > 1 && (
        <ul className="grid list-disc gap-1 pl-5">
          {texts.map(text => (
            <li key={text}>{text}.</li>
          ))}
        </ul>
      )}
      <div>
        <Button onClick={onResolve}>Trocar em Perícias e idiomas</Button>
      </div>
    </Callout>
  )
}
