import { Check } from 'lucide-react'
import { cx } from '../cx'

/** Uma opção (rádio) ou várias (caixa). */
export type ChoiceKind = 'radio' | 'checkbox'

/**
 * O marcador da escolha (DESIGN.md, Shapes): o círculo de uma opção e o quadrado de raio 5 px de
 * várias, com 20 px na `Option` e 18 px no `Pick`. Marcado, fica dourado: o círculo com o ponto, o
 * quadrado cheio com o visto. O estado vem do `aria-checked` do botão em volta (o grupo `choice`), e
 * o anel que acende no toque, do `data-lit` dele. O ponto deixa vazio o meio do anel, em vez de
 * pintá-lo com a cor do fundo: o marcador serve em qualquer fundo.
 */
export function ChoiceMarker({ kind, small = false, className }: { kind: ChoiceKind; small?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        'relative grid shrink-0 place-items-center border-2 border-line-strong group-aria-checked/choice:border-accent',
        'after:pointer-events-none after:absolute after:-inset-0.5 after:rounded-[inherit] after:border-2 after:border-accent after:opacity-0',
        'motion-safe:group-data-lit/choice:after:animate-light-up',
        small ? 'size-4.5' : 'size-5',
        kind === 'radio' ? 'rounded-full' : 'rounded-[5px] group-aria-checked/choice:bg-accent',
        className,
      )}
    >
      {kind === 'radio' ? (
        <span className={cx('scale-0 rounded-full bg-accent group-aria-checked/choice:scale-100', small ? 'size-1.5' : 'size-2')} />
      ) : (
        <Check size={small ? 12 : 13} strokeWidth={3.5} className="text-on-accent opacity-0 group-aria-checked/choice:opacity-100" />
      )}
    </span>
  )
}
