import type { ReactNode } from 'react'

/** O número que ainda não dá para calcular: o traço à vista, e as palavras para o leitor de tela. */
function NoValue() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">sem valor ainda</span>
    </>
  )
}

/**
 * O bloco de número (DESIGN.md, Conteúdo), dentro de um `StatGrid`: o valor grande em cima e o
 * rótulo embaixo. Na árvore, o rótulo vem antes, e o leitor de tela diz "CA 16". O valor `null` é o
 * número que ainda não dá para calcular (na Revisão, antes da escolha que ele pede): o "—".
 */
export function Stat({ label, value }: { label: ReactNode; value: ReactNode | null }) {
  return (
    <div className="flex min-w-0 flex-col-reverse items-center rounded-control border border-line bg-surface px-1.5 py-2 text-center font-sans">
      <dt className="text-tab font-medium text-ink-faint">{label}</dt>
      <dd className="font-title text-stat font-semibold text-ink tabular-nums lining-nums">{value ?? <NoValue />}</dd>
    </div>
  )
}
