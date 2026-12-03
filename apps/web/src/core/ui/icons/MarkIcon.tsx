import { SvgIcon, type IconProps } from './SvgIcon'

/** A marca do Grimório: um livro com o losango na capa. Fica na barra do topo, em 28 px e dourada. */
export function MarkIcon({ size = 28, ...props }: IconProps) {
  return (
    <SvgIcon size={size} viewBox="0 0 32 32" {...props}>
      <path d="M7 5h15a3 3 0 0 1 3 3v19H10a3 3 0 0 1-3-3z" />
      <path d="M7 24a3 3 0 0 1 3-3h15" />
      <path d="M16 9l3 4-3 4-3-4z" />
    </SvgIcon>
  )
}
