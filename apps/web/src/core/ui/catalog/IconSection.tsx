import { ArrowLeft, Check, ChevronRight, CircleHelp, Ellipsis, Search, Star, Undo2, X } from 'lucide-react'
import { D20Icon } from '../icons/D20Icon'
import { MarkIcon } from '../icons/MarkIcon'
import { SealIcon } from '../icons/SealIcon'
import { SigilIcon } from '../icons/SigilIcon'

/** Alguns ícones do Lucide, com o nome do que fazem na tela. */
const LUCIDE = [
  { name: 'Voltar', Icon: ArrowLeft },
  { name: 'Fechar', Icon: X },
  { name: 'Mais ações', Icon: Ellipsis },
  { name: 'Desfazer', Icon: Undo2 },
  { name: 'Ajuda', Icon: CircleHelp },
  { name: 'Favorito', Icon: Star },
  { name: 'Buscar', Icon: Search },
  { name: 'Feito', Icon: Check },
  { name: 'Abrir', Icon: ChevronRight },
] as const

const SIZES = [18, 20, 22] as const

/** Os ícones nossos, na cor de cada um, e os do Lucide nos três tamanhos, no traço de 1,75. */
export function IconSection() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="font-sans text-eyebrow uppercase text-ink-faint">Nossos (core/ui/icons)</h3>
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <li className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
            <MarkIcon className="shrink-0 text-accent" />
            <span className="text-small text-ink">Marca, 28 px</span>
          </li>
          <li className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
            <D20Icon className="shrink-0 text-accent" />
            <span className="text-small text-ink">d20, D&amp;D 5e</span>
          </li>
          <li className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
            <SigilIcon className="shrink-0 text-ordem" />
            <span className="text-small text-ink">Sigilo, Ordem</span>
          </li>
          <li className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
            <SealIcon size={56} className="shrink-0 text-accent" />
            <span className="text-small text-ink">Selo (132 px na ficha pronta)</span>
          </li>
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="font-sans text-eyebrow uppercase text-ink-faint">Lucide, um a um</h3>
        <ul className="grid grid-cols-3 gap-2 md:grid-cols-5">
          {LUCIDE.map(({ name, Icon }) => (
            <li key={name} className="space-y-2 rounded-card border border-line bg-surface p-3 text-ink-muted">
              <div aria-hidden="true" className="flex items-end gap-2">
                {SIZES.map(size => <Icon key={size} size={size} strokeWidth={1.75} />)}
              </div>
              <p className="text-meta text-ink">{name}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
