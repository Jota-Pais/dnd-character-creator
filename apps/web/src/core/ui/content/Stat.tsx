import type { ReactNode } from 'react'
import { cx } from '../cx'

/** O número que ainda não dá para calcular: o traço à vista, e as palavras para o leitor de tela. */
function NoValue() {
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">sem valor ainda</span>
    </>
  )
}

type StatBase = {
  label: ReactNode
  value: ReactNode | null
  /** A linha embaixo do número, menor: "era 15" (o efeito que o mudou), "passiva". */
  sub?: ReactNode
}

/** Tocável: o bloco inteiro é um botão que abre o "de onde vem" ou a receita do número. */
type StatOpen = {
  onOpen: () => void
  /** O nome do botão, com o número e o que ele abre ("Classe de Armadura 16: de onde vem"). */
  openLabel: string
}

export type StatProps = StatBase & (StatOpen | { onOpen?: undefined; openLabel?: undefined })

/**
 * O bloco de número (DESIGN.md, Conteúdo), dentro de um `StatGrid`: o valor grande em cima e o
 * rótulo embaixo. Na árvore, o rótulo vem antes, e o leitor de tela diz "CA 16". O valor `null` é o
 * número que ainda não dá para calcular (na Revisão, antes da escolha que ele pede): o "—".
 *
 * Com `onOpen` (o topo do jogo), o bloco inteiro é tocável: um botão do tamanho dele, dentro do
 * número, com o nome em `openLabel`, e o anel do foco em volta do bloco.
 */
export function Stat({ label, value, sub, onOpen, openLabel }: StatProps) {
  return (
    <div
      className={cx(
        'relative flex min-w-0 flex-col-reverse items-center rounded-control border border-line bg-surface px-1.5 py-2 text-center font-sans',
        onOpen && 'has-[button:hover]:border-line-strong',
      )}
    >
      <dt className="text-tab font-medium text-ink-faint">{label}</dt>
      <dd className="flex flex-col items-center">
        <span className="font-title text-stat font-semibold text-ink tabular-nums lining-nums">{value ?? <NoValue />}</span>
        {sub != null && <span className="max-w-full truncate text-tab text-ink-faint">{sub}</span>}
        {onOpen && (
          <button
            type="button"
            aria-label={openLabel}
            aria-haspopup="dialog"
            onClick={onOpen}
            className="absolute inset-0 rounded-control"
          />
        )}
      </dd>
    </div>
  )
}
