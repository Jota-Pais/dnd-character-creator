import { CardButton } from '../../../../../core/ui/actions/CardButton'
import { Callout } from '../../../../../core/ui/content/Callout'
import type { AbilitiesHelpView, QuickSuggestion } from './useAbilitiesStepView'

/**
 * A faixa da Ajuda ligada: onde o livro sugere os dois maiores valores, com a página, e, no arranjo e
 * na rolagem, um botão por combinação que o livro dá, com a condição dele embaixo. O toque põe só os
 * dois valores; o resto continua com a pessoa, e nada do que ela já pôs se perde.
 */
export function QuickBuildHelp({ help, onPlace }: { help: AbilitiesHelpView; onPlace: (suggestion: QuickSuggestion) => void }) {
  return (
    <Callout tone="help" title="Ajuda ligada." text={help.text}>
      {help.suggestions.length > 0 && (
        <div className="grid gap-2">
          {help.suggestions.map(suggestion => (
            <CardButton
              key={`${suggestion.first}-${suggestion.second}`}
              name={suggestion.label}
              line={suggestion.line ?? undefined}
              onClick={() => onPlace(suggestion)}
            />
          ))}
        </div>
      )}
    </Callout>
  )
}
