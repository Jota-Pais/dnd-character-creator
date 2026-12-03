import type { ReactNode, SVGProps } from 'react'

/** O que todo ícone nosso aceita (DESIGN.md, Iconography). */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'width' | 'height'> {
  /** O lado, em px. Os ícones de linha usam 18, 20 ou 22; a marca, o emblema e o selo têm o deles. */
  size?: number
  /**
   * O nome, quando o ícone diz algo sozinho (o emblema do sistema sem o nome dele ao lado). Sem ele,
   * o ícone é decorativo e sai da árvore de acessibilidade: quem fala é o texto ao lado.
   */
  label?: string
}

/**
 * O desenho comum dos ícones nossos, no traço do Lucide: linha de 1,5 na cor do texto, com as
 * pontas e as quinas arredondadas. Só os ícones de core/ui/icons o usam; a tela usa os ícones.
 */
export function SvgIcon({
  size = 22,
  label,
  viewBox = '0 0 24 24',
  strokeWidth = 1.5,
  children,
  ...rest
}: IconProps & { children: ReactNode }) {
  const naming = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...naming}
      {...rest}
    >
      {children}
    </svg>
  )
}
