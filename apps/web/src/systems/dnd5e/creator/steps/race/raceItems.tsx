import type { ChoiceItem } from '../../../../../core/ui/choice/ChoiceGroup'
import { Badge } from '../../../../../core/ui/content/Badge'

/** Uma opção da etapa Raça (a raça, a sub-raça), com o que a Ajuda ligada lhe acrescenta. */
export interface MarkedOption {
  value: string
  name: string
  line?: string
  /** O que a sub-raça acrescenta ("Sabedoria +1 · Tenacidade Anã"). */
  note?: string
  checked: boolean
  suggested: boolean
  badge: string | null
  fit: string | null
}

/**
 * As opções para o `ChoiceGroup`: embaixo da linha, o que a opção acrescenta e, com a Ajuda, a conta
 * (em `accent`, como a dica da Ajuda do catálogo) e o selo.
 */
export function toMarkedItems(options: readonly MarkedOption[]): ChoiceItem<string>[] {
  return options.map(option => ({
    value: option.value,
    name: option.name,
    line: option.line,
    extra:
      option.note || option.fit || option.badge ? (
        // O espaço entre as partes as separa na descrição que o leitor de tela lê ("…da Montanha.
        // Combina com Guerreiro"); na grade, o espaço sozinho não aparece.
        <span className="grid justify-items-start gap-1">
          {option.note && <span className="text-meta text-ink-faint">{option.note}</span>}{' '}
          {option.fit && <span className="text-small font-medium text-accent">{option.fit}</span>}{' '}
          {option.badge && <Badge tone="suggested">{option.badge}</Badge>}
        </span>
      ) : undefined,
    checked: option.checked,
    suggested: option.suggested,
  }))
}
