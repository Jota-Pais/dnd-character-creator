/** O cabeçalho das colunas, só para a vista: cada célula já diz ao leitor de tela o que é. */
export function TableHead({ labels }: { labels: readonly string[] }) {
  return labels.map((label, index) => (
    <span
      key={label}
      aria-hidden="true"
      className={index === labels.length - 1 ? 'text-right text-eyebrow text-ink-faint uppercase' : 'text-eyebrow text-ink-faint uppercase'}
    >
      {label}
    </span>
  ))
}

/**
 * O valor final com o modificador, "17 (+3)", como o livro escreve (Bruenor, p. 13). O espaço depois
 * do "final" fica fora do `span`: dentro dele, o nome acessível o perde ("final17").
 */
export function FinalCell({ id, text }: { id?: string; text: string }) {
  return (
    <p id={id} className="text-right font-semibold text-ink tabular-nums">
      <span className="sr-only">final</span> {text}
    </p>
  )
}
