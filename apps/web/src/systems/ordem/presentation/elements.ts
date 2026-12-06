import { Droplet, Eye, Ghost, Skull, Zap, type LucideIcon } from 'lucide-react'
import type { OrdemElement } from '@rpg/rules/systems/ordem/types/ritual'

/**
 * O ícone de cada elemento do Outro Lado (o redesenho Grimório, C5). O elemento aparece com o ícone e
 * o nome, sem cor própria: a paleta do app tem um destaque só, o dourado. É tela, não regra, então mora
 * no site; o nome vem do motor (`ELEMENT_NAMES`, ritualUtils).
 */
export const ELEMENT_ICONS: Record<OrdemElement, LucideIcon> = {
  blood: Droplet,
  death: Skull,
  energy: Zap,
  knowledge: Eye,
  fear: Ghost,
}
