import { Fragment, type ReactNode } from 'react'
import { cx } from '../cx'

/**
 * A região viva montada vazia (DESIGN.md, Camadas): o texto que chega depois dela é anunciado, e o
 * que já nasce com ela pode não ser. Por isso quem a usa a monta sempre, com ou sem texto: a resposta
 * de um toque, a dica de um valor inválido, o motivo de uma recusa. O texto que já existe ao abrir
 * (a prévia de uma folha) não vem aqui: ele vai no `aria-describedby` do botão que ele explica.
 *
 * A mesma frase repetida (a recusa do segundo toque) não muda o texto, e o leitor de tela não a diria
 * de novo: `turn` muda a cada resposta, e ela entra num nó novo.
 */
export function LiveRegion({ children, turn, as: Tag = 'p', hidden = false, id, className }: {
  /** O texto de agora; vazio, a região fica montada, à espera. */
  children?: ReactNode
  /** Muda a cada resposta, mesmo com a mesma frase (um contador de toques). */
  turn?: string | number
  as?: 'p' | 'div' | 'span'
  /** Só para o leitor de tela (`sr-only`): o texto já aparece de outro jeito na tela. */
  hidden?: boolean
  id?: string
  className?: string
}) {
  return (
    <Tag id={id} aria-live="polite" className={cx(hidden && 'sr-only', className)}>
      {children ? <Fragment key={turn}>{children}</Fragment> : null}
    </Tag>
  )
}
