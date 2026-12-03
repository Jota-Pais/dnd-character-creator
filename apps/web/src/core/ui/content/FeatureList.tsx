import type { ReactNode } from 'react'
import { cx } from '../cx'

export interface FeatureItem {
  /** O nome da característica ("Retomar o Fôlego"), ou a linha inteira da lista dos próximos níveis. */
  name: string
  /** O que ela faz, depois do nome em negrito. Sem ele, a linha é só o nome. */
  text?: ReactNode
}

/**
 * As características (DESIGN.md, Conteúdo): o nome em negrito e o que ela faz. A lista dos próximos
 * níveis (`later`) vem menor, em `ink-muted`, com a linha que quem usa monta ("3º nível: Arquétipo
 * Marcial", "NEX 40%: …").
 */
export function FeatureList({ items, later = false, className }: { items: FeatureItem[]; later?: boolean; className?: string }) {
  return (
    <ul data-later={later || undefined} className={cx('group/feats grid gap-2 font-sans', className)}>
      {items.map((item, index) => (
        <li
          key={`${index}-${item.name}`}
          className="text-lead text-ink group-data-later/feats:text-small group-data-later/feats:text-ink-muted"
        >
          {item.text != null ? (
            <>
              <b className="font-semibold">{item.name}.</b> {item.text}
            </>
          ) : (
            item.name
          )}
        </li>
      ))}
    </ul>
  )
}
