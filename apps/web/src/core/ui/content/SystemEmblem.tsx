import { cx } from '../cx'
import { D20Icon } from '../icons/D20Icon'
import { SigilIcon } from '../icons/SigilIcon'

/** O emblema de cada sistema: o d20 dourado do D&D e o sigilo carmim do Ordem. Quem escolhe é o sistema. */
export type EmblemId = 'd20' | 'sigil'

const ICONS = { d20: D20Icon, sigil: SigilIcon } as const

export interface SystemEmblemProps {
  emblem: EmblemId
  size?: number
  /** O nome, quando o emblema fala sozinho ("D&D 5e"). Sem ele, é enfeite: quem fala é o texto ao lado. */
  label?: string
  /** `ink`: na cor do texto em volta (a tinta da ficha impressa), no lugar da cor do sistema. */
  tone?: 'system' | 'ink'
  className?: string
}

/** O emblema do sistema (DESIGN.md, Conteúdo), na cor dele: a única coisa que muda de um sistema para o outro. */
export function SystemEmblem({ emblem, size = 22, label, tone = 'system', className }: SystemEmblemProps) {
  const Icon = ICONS[emblem]
  return (
    <Icon
      size={size}
      label={label}
      data-emblem={emblem}
      className={cx('shrink-0', tone === 'system' && 'data-[emblem=d20]:text-accent data-[emblem=sigil]:text-ordem', className)}
    />
  )
}
