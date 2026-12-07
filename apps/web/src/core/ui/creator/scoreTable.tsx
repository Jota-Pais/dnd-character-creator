/**
 * As peças da tabela de atributos dos criadores (o D&D e o Ordem): o cabeçalho das colunas e a célula
 * do valor final. A grade, as linhas e o "−" e o "+" ficam com a etapa de cada sistema.
 */

/**
 * De onde vem o motivo do "−" ou do "+" apagado de uma linha: a nota à vista (o mínimo, o máximo, a
 * faixa) ou o que sobra dos pontos. A etapa liga o texto ao botão pelo `aria-describedby`.
 */
export type LimitReason = 'note' | 'budget'

/** O motivo de cada botão da linha; null no botão aceso. */
export interface LimitReasons {
  decrease: LimitReason | null
  increase: LimitReason | null
}

export interface TableHeadProps {
  labels: readonly string[]
  /** A última coluna é a do valor final: o título se alinha à direita, como os números embaixo dele. */
  finalColumn?: boolean
}

/** O cabeçalho das colunas, só para a vista: cada célula já diz ao leitor de tela o que é. */
export function TableHead({ labels, finalColumn = true }: TableHeadProps) {
  return labels.map((label, index) => (
    <span
      key={label}
      aria-hidden="true"
      className={finalColumn && index === labels.length - 1 ? 'text-right text-eyebrow text-ink-faint uppercase' : 'text-eyebrow text-ink-faint uppercase'}
    >
      {label}
    </span>
  ))
}

/**
 * O valor final ("17 (+3)" no D&D, como o livro escreve, Bruenor, p. 13; "3" no Ordem). O espaço
 * depois do "final" fica fora do `span`: dentro dele, o nome acessível o perde ("final17").
 */
export function FinalCell({ id, text }: { id?: string; text: string }) {
  return (
    <p id={id} className="text-right font-semibold text-ink tabular-nums">
      <span className="sr-only">final</span> {text}
    </p>
  )
}
