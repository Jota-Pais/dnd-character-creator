/**
 * Concordância de número nos textos da tela: "1 disponível" / "2 disponíveis", sem o "(s)" de
 * formulário. A palavra vai no singular só com exatamente 1.
 */
export function pluralize(n: number, singular: string, plural: string): string {
  return n === 1 ? singular : plural
}

/**
 * Uma lista em português: "a", "a e b", "a, b e c". Com outra conjunção, "Força ou Destreza" e "não
 * aumenta Força, Destreza nem Constituição".
 */
export function joinPt(items: readonly string[], conjunction: 'e' | 'ou' | 'nem' = 'e'): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}` : items.join('')
}

/** O número com a palavra concordando: "1 Dado de Vida", "3 Dados de Vida". */
export function countLabel(n: number, singular: string, plural: string): string {
  return `${n} ${pluralize(n, singular, plural)}`
}

/**
 * A frase com a primeira letra em minúscula, para entrar no meio de outra: o motivo de pendência
 * "Escolher a classe" vira "Falta: escolher a classe.".
 */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}
