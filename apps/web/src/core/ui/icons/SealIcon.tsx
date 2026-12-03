import { SvgIcon, type IconProps } from './SvgIcon'

/**
 * O selo da ficha pronta: a marca do Grimório dentro de dois círculos, o de dentro pontilhado. É o
 * único momento alto do app (DESIGN.md, Motion: o carimbo). A capa do livro tapa o pontilhado com a
 * cor do fundo da tela, o `canvas`; o pontilhado tem as pontas retas, ou os traços viram pílulas.
 */
export function SealIcon({ size = 132, ...props }: IconProps) {
  return (
    <SvgIcon size={size} viewBox="0 0 120 120" strokeWidth={2} {...props}>
      <circle cx="60" cy="60" r="54" />
      <circle cx="60" cy="60" r="46" strokeDasharray="2 5" strokeLinecap="butt" />
      <path d="M38 34h34a6 6 0 0 1 6 6v46H44a6 6 0 0 1-6-6z" fill="var(--color-canvas)" />
      <path d="M38 80a6 6 0 0 1 6-6h34" />
      <path d="M58 42l7 9-7 9-7-9z" fill="currentColor" />
    </SvgIcon>
  )
}
