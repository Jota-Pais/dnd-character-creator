import { useId, type ReactNode } from 'react'
import { cx } from '../cx'

/** O que o `Field` entrega ao controle: o id do rótulo, a descrição (a dica e o erro) e o inválido. */
export interface FieldControlProps {
  id: string
  'aria-describedby': string | undefined
  'aria-invalid': true | undefined
}

/** O que todo campo aceita, além do valor. */
export interface FieldFrameProps {
  /** O rótulo, sempre à vista, acima da caixa. */
  label: string
  /** A dica, embaixo da caixa: o formato, o limite. */
  hint?: ReactNode
  /** O erro, numa região viva montada vazia: aparece embaixo da dica e pinta a borda. */
  error?: string | null
  /**
   * A tentativa do erro: o mesmo erro numa tentativa nova entra num parágrafo novo, para o leitor de
   * tela dizê-lo de novo.
   */
  errorKey?: string | number
  /** O id da caixa; sem ele, um do `useId`. */
  id?: string
  /** A descrição a mais, de quem usa (um aviso que mora fora do campo), somada à dica e ao erro. */
  'aria-describedby'?: string
  /** Só de lugar (margem, largura, grade). */
  className?: string
}

/**
 * A moldura dos campos (DESIGN.md, Campos): o rótulo à vista, a caixa, a dica e a região do erro,
 * ligadas à caixa pelo `aria-describedby`. A caixa vem de quem usa, pelo `children`, com as
 * propriedades que o `Field` dá.
 */
export function Field({
  label,
  hint,
  error,
  errorKey,
  id,
  'aria-describedby': describedBy,
  className,
  children,
}: FieldFrameProps & { children: (control: FieldControlProps) => ReactNode }) {
  const autoId = useId()
  const controlId = id ?? autoId
  const hintId = `${controlId}-dica`
  const errorId = `${controlId}-erro`
  // A região do erro existe sempre (a região viva precisa existir antes do texto), mas só descreve a
  // caixa quando tem o que dizer.
  const describedByIds = [hint ? hintId : null, error ? errorId : null, describedBy].filter(Boolean).join(' ')
  const control: FieldControlProps = {
    id: controlId,
    'aria-describedby': describedByIds || undefined,
    'aria-invalid': error ? true : undefined,
  }
  return (
    <div className={cx('grid', className)}>
      <label htmlFor={controlId} className="mb-1.5 font-sans text-small text-ink-muted">
        {label}
      </label>
      {children(control)}
      {hint && (
        <p id={hintId} className="mt-1.5 font-sans text-meta text-ink-faint">
          {hint}
        </p>
      )}
      <div id={errorId} aria-live="polite">
        {error && (
          <p key={errorKey} className="mt-1.5 font-sans text-meta text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
