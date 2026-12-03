import { SvgIcon, type IconProps } from './SvgIcon'

/** O sigilo, emblema do Ordem Paranormal: o círculo cortado por três traços. A cor é a `ordem`. */
export function SigilIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17M5 8l14 8M19 8L5 16" />
    </SvgIcon>
  )
}
